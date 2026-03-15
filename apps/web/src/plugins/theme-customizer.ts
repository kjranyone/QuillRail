import { Plugin } from "@/lib/plugins";
import { Metadata } from "next";

export const themeCustomizerPlugin: Plugin = {
  name: "theme-customizer",
  setup: ({ hooks }) => {
    hooks.addFilter("layout:body_class", (classes: string) => {
      return `${classes} quillrail-modern-theme`;
    });

    hooks.addFilter("layout:metadata", (metadata: Metadata) => {
      return {
        ...metadata,
        title: {
          default: "QuillRail - Modern Blog",
          template: "%s | QuillRail",
        },
        icons: {
          icon: "/favicon.ico",
        },
      };
    });
  },
};
