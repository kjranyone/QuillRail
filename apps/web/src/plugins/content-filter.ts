import { Plugin, hooks } from '../lib/plugins';

export const contentFilterPlugin: Plugin = {
  name: 'content-filter-plugin',
  setup: () => {
    hooks.addFilter('post:before_create', (body) => {
      console.log(`[Plugin] Filtering content before creation...`);
      return {
        ...body,
        content: body.content.replace(/WordPress/g, 'QuillRail (Filtered)'),
      };
    });
  },
};
