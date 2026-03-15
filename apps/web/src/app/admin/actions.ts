"use server";

import { signOut } from "@/auth";
import { auth } from "@/auth";
import { DrizzleThemeSettingsRepository } from "@/infrastructure/repositories/drizzle-theme-settings-repository";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import { ThemeSettings } from "@/domain/models/theme-settings";
import { revalidatePath } from "next/cache";

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

const themeSettingsRepository = new DrizzleThemeSettingsRepository();
const themeUseCases = new ThemeUseCases(themeSettingsRepository);

export async function getThemeSettingsAction() {
  return await themeUseCases.getThemeSettings();
}

export async function updateThemeSettingsAction(
  partial: Partial<ThemeSettings>,
) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const role = (session.user as { role: string }).role;
  if (role !== "admin") {
    throw new Error("Forbidden: Admin access required");
  }

  const result = await themeUseCases.updateThemeSettings(partial);
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return result;
}
