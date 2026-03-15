import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { adminOnlyMiddleware } from "@/lib/auth-middleware";
import type { ThemeSettings } from "@/domain/models/theme-settings";
import type { RouteRegister } from "../context";

export const registerThemeRoutes: RouteRegister = (app, useCases) => {
  app.get("/theme-settings", async (c) => {
    const settings = await useCases.theme.getThemeSettings();
    return c.json(settings);
  });

  app.put(
    "/theme-settings",
    adminOnlyMiddleware,
    zValidator(
      "json",
      z.object({
        siteTitle: z.string().optional(),
        siteDescription: z.string().optional(),
        customCss: z.string().optional(),
        footerText: z.string().optional(),
        colors: z
          .object({
            primary: z.string().optional(),
            background: z.string().optional(),
            foreground: z.string().optional(),
            accent: z.string().optional(),
            muted: z.string().optional(),
          })
          .optional(),
        typography: z
          .object({
            fontFamily: z.string().optional(),
            fontSize: z.string().optional(),
            headingFontFamily: z.string().optional(),
            lineHeight: z.string().optional(),
          })
          .optional(),
        layout: z
          .object({
            maxWidth: z.string().optional(),
            headerStyle: z.string().optional(),
            footerStyle: z.string().optional(),
          })
          .optional(),
      }),
    ),
    async (c) => {
      const body = c.req.valid("json");
      const updatedSettings = await useCases.theme.updateThemeSettings(
        body as unknown as Partial<ThemeSettings>,
      );
      return c.json(updatedSettings);
    },
  );
};
