import { Plugin } from "@/lib/plugins";
import { sanitizeHtml as sharedSanitizeHtml } from "@/lib/sanitize";
import type { CreatePostParams, UpdatePostParams } from "@/domain/models/post";

export const contentFilterPlugin: Plugin = {
  name: "content-filter",
  async setup({ hooks }) {
    hooks.addFilter<CreatePostParams>("post:before_create", async (params) => {
      if (params.content) {
        params.content = await sharedSanitizeHtml(params.content);
      }
      return params;
    });

    hooks.addFilter<UpdatePostParams>("post:before_update", async (params) => {
      if (params.content) {
        params.content = await sharedSanitizeHtml(params.content);
      }
      return params;
    });
  },
};
