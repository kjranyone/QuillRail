import { DrizzleThemeSettingsRepository } from '@/infrastructure/repositories/drizzle-theme-settings-repository'
import { ThemeUseCases } from '@/usecases/theme/theme-usecases'
import type { ThemeSettings } from '@/domain/models/theme-settings'
import { defaultThemeSettings } from '@/domain/models/theme-settings'

function generateCssVars(settings: ThemeSettings): string {
  return `:root {
    --theme-primary: ${settings.colors.primary};
    --theme-background: ${settings.colors.background};
    --theme-foreground: ${settings.colors.foreground};
    --theme-accent: ${settings.colors.accent};
    --theme-muted: ${settings.colors.muted};
    --theme-font-family: ${settings.typography.fontFamily};
    --theme-font-size: ${settings.typography.fontSize};
    --theme-heading-font-family: ${settings.typography.headingFontFamily};
    --theme-line-height: ${settings.typography.lineHeight};
    --theme-max-width: ${settings.layout.maxWidth};
  }`
}

export async function ThemeStyle() {
  let settings: ThemeSettings
  try {
    const repository = new DrizzleThemeSettingsRepository()
    const useCases = new ThemeUseCases(repository)
    settings = await useCases.getThemeSettings()
  } catch {
    settings = defaultThemeSettings
  }

  return <style dangerouslySetInnerHTML={{ __html: generateCssVars(settings) }} />
}
