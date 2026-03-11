import { Plugin } from '@/lib/plugins'

export const themeCustomizerPlugin: Plugin = {
  name: 'theme-customizer',
  setup: ({ hooks }) => {
    // WordPress like 'body_class' filter
    hooks.addFilter('layout:body_class', (classes: string) => {
      // In a real plugin, this might depend on settings or context
      return `${classes} quillrail-modern-theme`;
    });

    // WordPress like 'wp_head' equivalent for metadata
    hooks.addFilter('layout:metadata', (metadata: any) => {
      return {
        ...metadata,
        title: {
          default: 'QuillRail - Modern Blog',
          template: '%s | QuillRail',
        },
        icons: {
          icon: '/favicon.ico',
        }
      };
    });
  }
}
