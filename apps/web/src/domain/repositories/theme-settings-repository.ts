import { ThemeSettingRow } from '../models/theme-settings'

export interface ThemeSettingsRepository {
  findByKey(key: string): Promise<ThemeSettingRow | null>
  findAll(): Promise<ThemeSettingRow[]>
  upsert(key: string, value: string): Promise<ThemeSettingRow>
}
