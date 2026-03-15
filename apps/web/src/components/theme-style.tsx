import type { ThemeSettings } from "@/domain/models/theme-settings";
import { getCachedThemeSettings } from "@/lib/theme";

const DANGEROUS_CSS =
  /url\s*\(|@import|expression\s*\(|behavior\s*\(|-moz-binding/i;

function sanitizeCustomCss(css: string): string {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  if (DANGEROUS_CSS.test(stripped)) {
    return "";
  }
  return css.replace(/<\/style/gi, "<\\/style");
}

function sanitizeCssValue(value: string): string {
  if (/[{};]/.test(value)) {
    return "";
  }
  const stripped = value.replace(/\/\*[\s\S]*?\*\//g, "");
  if (DANGEROUS_CSS.test(stripped)) {
    return "";
  }
  return value.replace(/<\/style/gi, "<\\/style");
}

function generateCssVars(settings: ThemeSettings): string {
  return `:root {
    --theme-primary: ${sanitizeCssValue(settings.colors.primary)};
    --theme-background: ${sanitizeCssValue(settings.colors.background)};
    --theme-foreground: ${sanitizeCssValue(settings.colors.foreground)};
    --theme-accent: ${sanitizeCssValue(settings.colors.accent)};
    --theme-muted: ${sanitizeCssValue(settings.colors.muted)};
    --theme-font-family: ${sanitizeCssValue(settings.typography.fontFamily)};
    --theme-font-size: ${sanitizeCssValue(settings.typography.fontSize)};
    --theme-heading-font-family: ${sanitizeCssValue(settings.typography.headingFontFamily)};
    --theme-line-height: ${sanitizeCssValue(settings.typography.lineHeight)};
    --theme-max-width: ${sanitizeCssValue(settings.layout.maxWidth)};
  }`;
}

export async function ThemeStyle() {
  const settings = await getCachedThemeSettings();
  const css = generateCssVars(settings);

  let safeCustomCss = "";
  if (settings.customCss) {
    safeCustomCss = sanitizeCustomCss(settings.customCss);
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {safeCustomCss && (
        <style dangerouslySetInnerHTML={{ __html: safeCustomCss }} />
      )}
    </>
  );
}
