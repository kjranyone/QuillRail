import { ThemeSettingsRepository } from "@/domain/repositories/theme-settings-repository";
import {
  ThemeSettings,
  ThemeSettingKey,
  defaultThemeSettings,
} from "@/domain/models/theme-settings";
import { hooks } from "@/lib/plugins";

export class ThemeUseCases {
  constructor(private repository: ThemeSettingsRepository) {}

  async getThemeSettings(): Promise<ThemeSettings> {
    const rows = await this.repository.findAll();

    const settings: ThemeSettings = { ...defaultThemeSettings };

    for (const row of rows) {
      const key = row.key as ThemeSettingKey;
      if (key in defaultThemeSettings) {
        try {
          (settings as unknown as Record<string, unknown>)[key] = JSON.parse(
            row.value,
          );
        } catch {
          // invalid JSON — keep default
        }
      }
    }

    return settings;
  }

  async updateThemeSettings(
    partial: Partial<ThemeSettings>,
  ): Promise<ThemeSettings> {
    const filtered = await hooks.applyFilters("theme:before_save", partial);

    for (const [key, value] of Object.entries(filtered)) {
      if (key in defaultThemeSettings) {
        await this.repository.upsert(key, JSON.stringify(value));
      }
    }

    return this.getThemeSettings();
  }
}
