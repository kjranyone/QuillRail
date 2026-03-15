import type { ThemeSettings } from "@/domain/models/theme-settings";
import { getCachedThemeSettings } from "@/lib/theme";

const DANGEROUS_CSS =
  /url\s*\(|@import|expression\s*\(|behavior\s*\(|-moz-binding/i;

/**
 * Decode CSS escape sequences (e.g. \75, \72\6C → "url") before
 * checking for dangerous patterns. This prevents bypass via CSS escapes.
 */
function decodeCssEscapes(str: string): string {
  // Handle backslash followed by 1-6 hex digits (CSS escape sequence)
  return str.replace(
    /\\([0-9a-fA-F]{1,6})\s?/g,
    (_, hex) => {
      const cp = parseInt(hex, 16);
      // Clamp to valid Unicode range to avoid RangeError from String.fromCodePoint
      return String.fromCodePoint(cp > 0x10ffff ? 0xfffd : cp);
    },
  );
}

function sanitizeCustomCss(css: string): string {
  // Decode CSS escape sequences to detect obfuscated dangerous patterns
  const decoded = decodeCssEscapes(css);
  const stripped = decoded.replace(/\/\*[\s\S]*?\*\//g, "");
  if (DANGEROUS_CSS.test(stripped)) {
    return "";
  }
  // Escape < to prevent HTML injection (</style> and <script>)
  return css.replace(/</g, "\\3c ");
}

function sanitizeCssValue(value: string): string {
  if (/[{};]/.test(value)) {
    return "";
  }
  // Decode CSS escape sequences to detect obfuscated dangerous patterns
  const decoded = decodeCssEscapes(value);
  const stripped = decoded.replace(/\/\*[\s\S]*?\*\//g, "");
  if (DANGEROUS_CSS.test(stripped)) {
    return "";
  }
  // Escape < to prevent HTML injection
  return value.replace(/</g, "\\3c ");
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
