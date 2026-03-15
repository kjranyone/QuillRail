import { Plugin } from "../lib/plugins";
import { adminOnlyMiddleware } from "@/lib/auth-middleware";
import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { DrizzleUserRepository } from "@/infrastructure/repositories/drizzle-user-repository";
import { ImportWordPressPostsUseCase } from "@/usecases/post/import-wordpress-posts";
import { ImportWordPressMediaUseCase } from "@/usecases/media/import-wordpress-media";
import { getCloudflareContext } from "@opennextjs/cloudflare";

function getR2Bucket(): R2Bucket | null {
  try {
    const { env } = getCloudflareContext();
    return env.R2;
  } catch {
    return null;
  }
}

export const wordpressImportPlugin: Plugin = {
  name: "wordpress-import-plugin",
  setup: ({ app }) => {
    if (!app) return;

    const postRepository = new DrizzlePostRepository();
    const userRepository = new DrizzleUserRepository();
    const importPostsUseCase = new ImportWordPressPostsUseCase(
      postRepository,
      userRepository,
    );

    app.use("/import/*", adminOnlyMiddleware);

    app.post("/import/wordpress", async (c) => {
      const formData = await c.req.formData();
      const file = formData.get("file") as File;
      const targetAuthorId = formData.get("authorId") as string;
      const importMedia = formData.get("importMedia") === "true";

      if (!file) {
        return c.json({ error: "No file uploaded" }, 400);
      }

      if (!targetAuthorId) {
        return c.json({ error: "authorId is required for import" }, 400);
      }

      try {
        const xmlText = await file.text();

        let mediaResults: { originalUrl: string; newUrl: string }[] = [];
        const urlMappings = new Map<string, string>();

        if (importMedia) {
          const r2 = getR2Bucket();
          if (r2) {
            const publicUrl = process.env.R2_PUBLIC_URL || "";
            const importMediaUseCase = new ImportWordPressMediaUseCase(
              r2,
              publicUrl,
            );
            mediaResults = await importMediaUseCase.importAll(xmlText);

            for (const result of mediaResults) {
              urlMappings.set(result.originalUrl, result.newUrl);
            }
          }
        }

        const importedPosts = await importPostsUseCase.execute(
          xmlText,
          targetAuthorId,
          urlMappings,
        );

        return c.json({
          message: `Imported ${importedPosts.length} posts${mediaResults.length > 0 ? ` and ${mediaResults.length} media files` : ""}`,
          postCount: importedPosts.length,
          mediaCount: mediaResults.length,
          media: mediaResults,
        });
      } catch (e: unknown) {
        return c.json(
          { error: e instanceof Error ? e.message : "Unknown error" },
          400,
        );
      }
    });

    app.post("/import/wordpress/media", async (c) => {
      const formData = await c.req.formData();
      const file = formData.get("file") as File;

      if (!file) {
        return c.json({ error: "No file uploaded" }, 400);
      }

      const r2 = getR2Bucket();
      if (!r2) {
        return c.json({ error: "R2 bucket not configured" }, 500);
      }

      try {
        const xmlText = await file.text();
        const publicUrl = process.env.R2_PUBLIC_URL || "";
        const importMediaUseCase = new ImportWordPressMediaUseCase(
          r2,
          publicUrl,
        );
        const results = await importMediaUseCase.importAll(xmlText);

        return c.json({
          message: `Imported ${results.length} media files`,
          count: results.length,
          media: results,
        });
      } catch (e: unknown) {
        return c.json(
          { error: e instanceof Error ? e.message : "Unknown error" },
          400,
        );
      }
    });
  },
};
