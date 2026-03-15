import { transform } from "ultrahtml";
import sanitize from "ultrahtml/transformers/sanitize";
import { Plugin } from "@/lib/plugins";
import type { CreatePostParams, UpdatePostParams } from "@/domain/models/post";

export const contentFilterPlugin: Plugin = {
  name: "content-filter",
  async setup({ hooks }) {
    hooks.addFilter<CreatePostParams>("post:before_create", async (params) => {
      if (params.content) {
        params.content = await sanitizeHtml(params.content);
      }
      return params;
    });

    hooks.addFilter<UpdatePostParams>("post:before_update", async (params) => {
      if (params.content) {
        params.content = await sanitizeHtml(params.content);
      }
      return params;
    });
  },
};

async function sanitizeHtml(input: string) {
  // UltraHTML sanitize is async and follows a specific whitelist
  // Adjust allowed elements based on TipTap requirements
  return await transform(input, [
    sanitize({
      allowElements: [
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "p",
        "br",
        "hr",
        "b",
        "i",
        "em",
        "strong",
        "strike",
        "u",
        "a",
        "ul",
        "ol",
        "li",
        "code",
        "pre",
        "blockquote",
        "img",
        "table",
        "thead",
        "tbody",
        "tr",
        "th",
        "td",
      ],
      allowAttributes: {
        a: ["href", "title", "target", "rel"],
        img: ["src", "alt", "title", "width", "height"],
        code: ["class"],
        pre: ["class"],
        th: ["colspan", "rowspan"],
        td: ["colspan", "rowspan"],
      },
    }),
  ]);
}
