import { ThemeSettingsRepository } from '@/domain/repositories/theme-settings-repository'
import { ThemeSettingRow } from '@/domain/models/theme-settings'
import { db } from '@/db'
import { themeSettings } from '@/db/schema'
import { eq } from 'drizzle-orm'

export class DrizzleThemeSettingsRepository implements ThemeSettingsRepository {
  async findByKey(key: string): Promise<ThemeSettingRow | null> {
    const result = await db.query.themeSettings.findFirst({
      where: eq(themeSettings.key, key),
    })
    return (result as ThemeSettingRow) || null
  }

  async findAll(): Promise<ThemeSettingRow[]> {
    const results = await db.query.themeSettings.findMany()
    return results as ThemeSettingRow[]
  }

  async upsert(key: string, value: string): Promise<ThemeSettingRow> {
    const existing = await this.findByKey(key)

    if (existing) {
      const [result] = await db
        .update(themeSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(themeSettings.key, key))
        .returning()
      return result as ThemeSettingRow
    }

    const [result] = await db
      .insert(themeSettings)
      .values({ key, value })
      .returning()
    return result as ThemeSettingRow
  }
}
