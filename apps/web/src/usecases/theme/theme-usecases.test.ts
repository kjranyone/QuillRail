import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ThemeUseCases } from './theme-usecases'
import { ThemeSettingsRepository } from '@/domain/repositories/theme-settings-repository'
import { ThemeSettingRow, defaultThemeSettings } from '@/domain/models/theme-settings'
import { hooks } from '@/lib/plugins'

function createMockRepository(): ThemeSettingsRepository {
  return {
    findByKey: vi.fn(),
    findAll: vi.fn(),
    upsert: vi.fn(),
  }
}

const mockColorRow: ThemeSettingRow = {
  id: 'row-1',
  key: 'colors',
  value: JSON.stringify({
    primary: '#ff0000',
    background: '#000000',
    foreground: '#ffffff',
    accent: '#00ff00',
    muted: '#333333',
  }),
  updatedAt: new Date('2026-01-01'),
}

describe('ThemeUseCases', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('getThemeSettings', () => {
    it('DB にデータがない場合はデフォルト設定を返す', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([])
      const useCases = new ThemeUseCases(repo)

      const result = await useCases.getThemeSettings()

      expect(repo.findAll).toHaveBeenCalled()
      expect(result).toEqual(defaultThemeSettings)
    })

    it('DB のデータでデフォルト値を上書きする', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([mockColorRow])
      const useCases = new ThemeUseCases(repo)

      const result = await useCases.getThemeSettings()

      expect(result.colors.primary).toBe('#ff0000')
      expect(result.colors.background).toBe('#000000')
      // typography and layout should remain default
      expect(result.typography).toEqual(defaultThemeSettings.typography)
      expect(result.layout).toEqual(defaultThemeSettings.layout)
    })

    it('不正な JSON の場合はデフォルト値を使用する', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([
        { id: 'row-bad', key: 'colors', value: 'invalid-json', updatedAt: new Date() },
      ])
      const useCases = new ThemeUseCases(repo)

      const result = await useCases.getThemeSettings()

      expect(result.colors).toEqual(defaultThemeSettings.colors)
    })

    it('未知のキーは無視する', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([
        { id: 'row-unknown', key: 'unknownKey', value: '{}', updatedAt: new Date() },
      ])
      const useCases = new ThemeUseCases(repo)

      const result = await useCases.getThemeSettings()

      expect(result).toEqual(defaultThemeSettings)
    })
  })

  describe('updateThemeSettings', () => {
    it('colors を更新すると upsert が呼ばれる', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([])
      ;(repo.upsert as ReturnType<typeof vi.fn>).mockResolvedValue(mockColorRow)
      vi.spyOn(hooks, 'applyFilters').mockImplementation((_name, value) => value)
      const useCases = new ThemeUseCases(repo)

      const newColors = {
        primary: '#ff0000',
        background: '#000000',
        foreground: '#ffffff',
        accent: '#00ff00',
        muted: '#333333',
      }
      await useCases.updateThemeSettings({ colors: newColors })

      expect(repo.upsert).toHaveBeenCalledWith('colors', JSON.stringify(newColors))
    })

    it('theme:before_save フィルターが適用される', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([])
      ;(repo.upsert as ReturnType<typeof vi.fn>).mockResolvedValue(mockColorRow)
      const filterSpy = vi.spyOn(hooks, 'applyFilters').mockImplementation((_name, value) => value)
      const useCases = new ThemeUseCases(repo)

      const partial = { colors: defaultThemeSettings.colors }
      await useCases.updateThemeSettings(partial)

      expect(filterSpy).toHaveBeenCalledWith('theme:before_save', partial)
    })

    it('複数のセクションを同時に更新できる', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([])
      ;(repo.upsert as ReturnType<typeof vi.fn>).mockResolvedValue(mockColorRow)
      vi.spyOn(hooks, 'applyFilters').mockImplementation((_name, value) => value)
      const useCases = new ThemeUseCases(repo)

      await useCases.updateThemeSettings({
        colors: defaultThemeSettings.colors,
        typography: defaultThemeSettings.typography,
      })

      expect(repo.upsert).toHaveBeenCalledTimes(2)
      expect(repo.upsert).toHaveBeenCalledWith('colors', JSON.stringify(defaultThemeSettings.colors))
      expect(repo.upsert).toHaveBeenCalledWith('typography', JSON.stringify(defaultThemeSettings.typography))
    })

    it('更新後に最新の設定を返す', async () => {
      const repo = createMockRepository()
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([mockColorRow])
      ;(repo.upsert as ReturnType<typeof vi.fn>).mockResolvedValue(mockColorRow)
      vi.spyOn(hooks, 'applyFilters').mockImplementation((_name, value) => value)
      const useCases = new ThemeUseCases(repo)

      const result = await useCases.updateThemeSettings({
        colors: JSON.parse(mockColorRow.value),
      })

      expect(result.colors.primary).toBe('#ff0000')
    })
  })
})
