import { Plugin, hooks } from '../lib/plugins';

export const loggerPlugin: Plugin = {
  name: 'logger-plugin',
  setup: () => {
    hooks.addAction('post:after_create', (post) => {
      console.log(`[Plugin] New post created: ${post.title} (ID: ${post.id})`);
    });
  },
};
