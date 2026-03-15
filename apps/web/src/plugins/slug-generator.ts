import { Plugin } from "../lib/plugins";
import type { CreatePostParams, UpdatePostParams } from "@/domain/models/post";

export const slugGeneratorPlugin: Plugin = {
  name: "slug-generator-plugin",
  setup: ({ hooks }) => {
    hooks.addFilter<CreatePostParams>("post:before_create", (body) => {
      if (!body.slug && body.title) {
        console.log(`[Plugin] Generating slug from title: ${body.title}`);
        body.slug = body.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      }
      return body;
    });

    hooks.addFilter<UpdatePostParams>("post:before_update", (body) => {
      if (body.title && !body.slug) {
        console.log(`[Plugin] Updating slug from title: ${body.title}`);
        body.slug = body.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      }
      return body;
    });
  },
};
