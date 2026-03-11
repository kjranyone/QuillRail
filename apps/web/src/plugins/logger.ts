import { Plugin } from '../lib/plugins';

export const loggerPlugin: Plugin = {
  name: 'logger-plugin',
  setup: (app) => {
    // Basic Hono middleware for logging requests
    app.use('*', async (c, next) => {
      const { method, path } = c.req;
      console.log(`[HTTP] ${method} ${path}`);
      await next();
    });
  },
  onInit: async (hooks) => {
    hooks.addAction('post:after_create', (post) => {
      console.log(`[Audit] [CREATE] Post "${post.title}" (ID: ${post.id}) by ${post.authorId}`);
    });

    hooks.addAction('post:after_update', (post) => {
      console.log(`[Audit] [UPDATE] Post "${post.title}" (ID: ${post.id}) updated`);
    });

    hooks.addAction('post:after_delete', (post) => {
      console.log(`[Audit] [DELETE] Post "${post.title}" (ID: ${post.id}) deleted`);
    });

    hooks.addAction('user:login', (user) => {
      console.log(`[Audit] [LOGIN] User ${user.email} logged in`);
    });
  }
};
