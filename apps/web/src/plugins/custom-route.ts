import { Plugin } from '../lib/plugins';

export const customRoutePlugin: Plugin = {
  name: 'custom-route-plugin',
  setup: ({ app }) => {
    if (!app) return;
    app.get('/hello-plugin', (c) => {
      return c.json({ message: 'Hello from Plugin!' });
    });
  },
};
