"use server";

import { signOut } from "@/auth";
import { auth } from "@/auth";
import { DrizzleThemeSettingsRepository } from "@/infrastructure/repositories/drizzle-theme-settings-repository";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import type { ThemeSettings } from "@/domain/models/theme-settings";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const themeSettingsSchema = z.object({
  siteTitle: z.string().max(200).optional(),
  siteDescription: z.string().max(1000).optional(),
  customCss: z.string().max(50000).optional(),
  footerText: z.string().max(500).optional(),
  colors: z
    .object({
      primary: z.string().max(50),
      background: z.string().max(50),
      foreground: z.string().max(50),
      accent: z.string().max(50),
      muted: z.string().max(50),
    })
    .optional(),
  typography: z
    .object({
      fontFamily: z.string().max(200),
      fontSize: z.string().max(20),
      headingFontFamily: z.string().max(200),
      lineHeight: z.string().max(10),
    })
    .optional(),
  layout: z
    .object({
      maxWidth: z.string().max(20),
      headerStyle: z.enum(["simple", "centered", "logo-left"]),
      footerStyle: z.enum(["minimal", "columns", "centered"]),
    })
    .optional(),
});

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

const themeSettingsRepository = new DrizzleThemeSettingsRepository();
const themeUseCases = new ThemeUseCases(themeSettingsRepository);

export async function getThemeSettingsAction() {
  return await themeUseCases.getThemeSettings();
}

export async function updateThemeSettingsAction(
  input: Partial<ThemeSettings>,
) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const role = (session.user as { role: string }).role;
  if (role !== "admin") {
    throw new Error("Forbidden: Admin access required");
  }

  // Validate input structure and types
  const parsed = themeSettingsSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      `Invalid theme settings: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }

  const result = await themeUseCases.updateThemeSettings(parsed.data);
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return result;
}
