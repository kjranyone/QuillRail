import { DrizzleThemeSettingsRepository } from "@/infrastructure/repositories/drizzle-theme-settings-repository";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import {
  ThemeSettings,
  defaultThemeSettings,
} from "@/domain/models/theme-settings";
import { cache } from "react";

export const getCachedThemeSettings = cache(
  async (): Promise<ThemeSettings> => {
    try {
      const repository = new DrizzleThemeSettingsRepository();
      const useCases = new ThemeUseCases(repository);
      return await useCases.getThemeSettings();
    } catch (error) {
      console.error("Failed to fetch theme settings:", error);
      return defaultThemeSettings;
    }
  },
);
