import { PostRepository } from "@/domain/repositories/post-repository";
import { UserRepository } from "@/domain/repositories/user-repository";
import { XMLParser } from "fast-xml-parser";
import { Post } from "@/domain/models/post";

export class ImportWordPressPostsUseCase {
  constructor(
    private postRepository: PostRepository,
    private userRepository: UserRepository,
  ) {}

  async execute(
    fileContent: string,
    targetAuthorId: string,
    urlMappings: Map<string, string> = new Map<string, string>(),
  ): Promise<Post[]> {
    const author = await this.userRepository.findById(targetAuthorId);
    if (!author) {
      throw new Error("Specified author does not exist");
    }

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      removeNSPrefix: true,
    });
    const jsonObj = parser.parse(fileContent);

    if (!jsonObj.rss?.channel) {
      throw new Error(
        "Invalid WordPress XML format: rss or channel tag not found",
      );
    }

    const items = jsonObj.rss.channel.item;
    if (!items) {
      return [];
    }

    const postItems = Array.isArray(items) ? items : [items];
    const importedPosts: Post[] = [];

    for (const item of postItems) {
      const postType = item.post_type;
      if (postType !== "post" && postType !== "page") continue;

      const title = item.title;
      const rawContent =
        item.encoded || item["content:encoded"] || item.description || "";
      if (!title || !rawContent) continue;

      const slug = (
        item.post_name ||
        item["wp:post_name"] ||
        title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      ).substring(0, 256);
      const status =
        item.status === "publish" || item["wp:status"] === "publish"
          ? "published"
          : "draft";

      const postDate = item.post_date || item["wp:post_date"];

      let content = rawContent;
      if (typeof content !== "string") {
        content = String(content);
      }

      if (urlMappings && urlMappings.size > 0) {
        content = this.replaceUrls(content, urlMappings);
      }

      try {
        const newPost = await this.postRepository.create({
          title,
          content,
          slug,
          status:
            status === "published" || status === "draft" ? status : "draft",
          authorId: targetAuthorId,
          createdAt: postDate ? new Date(postDate) : new Date(),
        });

        if (newPost) {
          importedPosts.push(newPost);
        }
      } catch (e) {
        console.error(`Failed to import post: ${title}`, e);
      }
    }

    return importedPosts;
  }

  private replaceUrls(content: string, mappings: Map<string, string>): string {
    let result = content;
    for (const [original, newUrl] of mappings) {
      try {
        const escaped = original.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        result = result.replace(new RegExp(escaped, "g"), newUrl);
      } catch (e) {
        console.error(`Failed to replace URL: ${original}`, e);
      }
    }
    return result;
  }
}
