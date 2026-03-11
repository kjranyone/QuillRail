export interface ThemeColors {
  primary: string
  background: string
  foreground: string
  accent: string
  muted: string
}

export interface ThemeTypography {
  fontFamily: string;
  fontSize: string;
  headingFontFamily: string;
  lineHeight: string;
}

export interface ThemeLayout {
  maxWidth: string;
  headerStyle: "simple" | "centered" | "logo-left";
  footerStyle: "minimal" | "columns" | "centered";
}

export interface ThemeSettings {
  colors: ThemeColors;
  typography: ThemeTypography;
  layout: ThemeLayout;
  siteTitle: string;
  siteDescription: string;
  customCss?: string;
  footerText?: string;
}

export const defaultThemeSettings: ThemeSettings = {
  colors: {
    primary: "#18181b",
    background: "#ffffff",
    foreground: "#171717",
    accent: "#3b82f6",
    muted: "#f4f4f5",
  },
  typography: {
    fontFamily: "Geist, sans-serif",
    fontSize: "16px",
    headingFontFamily: "Geist, sans-serif",
    lineHeight: "1.75",
  },
  layout: {
    maxWidth: "768px",
    headerStyle: "simple",
    footerStyle: "minimal",
  },
  siteTitle: "QuillRail",
  siteDescription: "A modern headless CMS for the edge.",
};

export type ThemeSettingKey = keyof ThemeSettings;

export interface ThemeSettingRow {
  id: string;
  key: string;
  value: string;
  updatedAt: Date;
}
