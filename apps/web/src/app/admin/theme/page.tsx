"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type {
  ThemeSettings,
  ThemeColors,
  ThemeTypography,
  ThemeLayout,
} from "@/domain/models/theme-settings";

const defaultSettings: ThemeSettings = {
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
};

function settingsToCssVars(settings: ThemeSettings): Record<string, string> {
  return {
    "--theme-primary": settings.colors.primary,
    "--theme-background": settings.colors.background,
    "--theme-foreground": settings.colors.foreground,
    "--theme-accent": settings.colors.accent,
    "--theme-muted": settings.colors.muted,
    "--theme-font-family": settings.typography.fontFamily,
    "--theme-font-size": settings.typography.fontSize,
    "--theme-heading-font-family": settings.typography.headingFontFamily,
    "--theme-line-height": settings.typography.lineHeight,
    "--theme-max-width": settings.layout.maxWidth,
  };
}

type Section = "colors" | "typography" | "layout";

export default function ThemeCustomizerPage() {
  const [settings, setSettings] = useState<ThemeSettings>(defaultSettings);
  const [savedSettings, setSavedSettings] =
    useState<ThemeSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [activeSection, setActiveSection] = useState<Section>("colors");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Fetch current settings
  useEffect(() => {
    fetch("/api/theme/settings")
      .then((res) => res.json())
      .then((data) => {
        const themeData = data as ThemeSettings;
        setSettings(themeData);
        setSavedSettings(themeData);
      })
      .catch(() => {
        // use defaults
      })
      .finally(() => setLoading(false));
  }, []);

  // Send CSS variables to iframe on every change
  const syncPreview = useCallback(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: "theme-preview-update",
          cssVariables: settingsToCssVars(settings),
        },
        "*",
      );
    }
  }, [settings]);

  useEffect(() => {
    syncPreview();
  }, [syncPreview]);

  // Also sync when iframe loads
  const handleIframeLoad = () => {
    syncPreview();
  };

  const hasChanges = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/theme/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("保存に失敗しました");
      const updated = (await res.json()) as ThemeSettings;
      setSettings(updated);
      setSavedSettings(updated);
      setMessage({ type: "success", text: "テーマ設定を公開しました" });
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "保存に失敗しました";
      setMessage({ type: "error", text: errorMessage });
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setSettings(savedSettings);
    setMessage(null);
  }

  function handleResetToDefault() {
    setSettings(defaultSettings);
    setMessage(null);
  }

  function updateColors(partial: Partial<ThemeColors>) {
    setSettings((prev) => ({
      ...prev,
      colors: { ...prev.colors, ...partial },
    }));
  }

  function updateTypography(partial: Partial<ThemeTypography>) {
    setSettings((prev) => ({
      ...prev,
      typography: { ...prev.typography, ...partial },
    }));
  }

  function updateLayout(partial: Partial<ThemeLayout>) {
    setSettings((prev) => ({
      ...prev,
      layout: { ...prev.layout, ...partial },
    }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-500">読み込み中...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-zinc-900 text-white border-b border-zinc-700">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/posts"
            className="text-sm text-zinc-400 hover:text-white transition-colors"
          >
            ← 管理画面に戻る
          </Link>
          <span className="text-sm font-semibold">テーマカスタマイザー</span>
        </div>
        <div className="flex items-center gap-3">
          {message && (
            <span
              className={`text-xs px-3 py-1 rounded ${
                message.type === "success"
                  ? "bg-green-600/20 text-green-400"
                  : "bg-red-600/20 text-red-400"
              }`}
            >
              {message.text}
            </span>
          )}
          <button
            onClick={handleResetToDefault}
            className="text-xs text-zinc-400 hover:text-white transition-colors px-3 py-1.5"
          >
            初期値に戻す
          </button>
          <button
            onClick={handleReset}
            disabled={!hasChanges}
            className="text-xs text-zinc-400 hover:text-white transition-colors px-3 py-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            変更を破棄
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="bg-blue-600 text-white text-sm px-5 py-1.5 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {saving ? "保存中..." : "公開する"}
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Settings panel (left) */}
        <div className="w-80 bg-white border-r overflow-y-auto flex-shrink-0">
          {/* Section tabs */}
          <div className="flex border-b">
            {(
              [
                { key: "colors", icon: "🎨", label: "カラー" },
                { key: "typography", icon: "✏️", label: "文字" },
                { key: "layout", icon: "📐", label: "レイアウト" },
              ] as { key: Section; icon: string; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveSection(tab.key)}
                className={`flex-1 py-3 text-xs font-medium text-center transition-colors ${
                  activeSection === tab.key
                    ? "text-zinc-900 border-b-2 border-zinc-900"
                    : "text-zinc-400 hover:text-zinc-600"
                }`}
              >
                <span className="block text-base mb-0.5">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-5">
            {/* Colors section */}
            {activeSection === "colors" && (
              <>
                <h3 className="text-sm font-semibold text-gray-900">
                  カラー設定
                </h3>
                <ColorInput
                  label="メインカラー"
                  value={settings.colors.primary}
                  onChange={(v) => updateColors({ primary: v })}
                />
                <ColorInput
                  label="背景色"
                  value={settings.colors.background}
                  onChange={(v) => updateColors({ background: v })}
                />
                <ColorInput
                  label="テキスト色"
                  value={settings.colors.foreground}
                  onChange={(v) => updateColors({ foreground: v })}
                />
                <ColorInput
                  label="アクセント色"
                  value={settings.colors.accent}
                  onChange={(v) => updateColors({ accent: v })}
                />
                <ColorInput
                  label="ミュート色"
                  value={settings.colors.muted}
                  onChange={(v) => updateColors({ muted: v })}
                />
              </>
            )}

            {/* Typography section */}
            {activeSection === "typography" && (
              <>
                <h3 className="text-sm font-semibold text-gray-900">
                  タイポグラフィ設定
                </h3>
                <SelectInput
                  label="本文フォント"
                  value={settings.typography.fontFamily}
                  onChange={(v) => updateTypography({ fontFamily: v })}
                  options={[
                    { value: "Geist, sans-serif", label: "Geist (デフォルト)" },
                    {
                      value: '"Noto Sans JP", sans-serif',
                      label: "Noto Sans JP",
                    },
                    { value: "Georgia, serif", label: "Georgia (セリフ)" },
                    {
                      value: '"Courier New", monospace',
                      label: "Courier New (等幅)",
                    },
                    { value: "system-ui, sans-serif", label: "System UI" },
                  ]}
                />
                <SelectInput
                  label="見出しフォント"
                  value={settings.typography.headingFontFamily}
                  onChange={(v) => updateTypography({ headingFontFamily: v })}
                  options={[
                    { value: "Geist, sans-serif", label: "Geist (デフォルト)" },
                    {
                      value: '"Noto Sans JP", sans-serif',
                      label: "Noto Sans JP",
                    },
                    { value: "Georgia, serif", label: "Georgia (セリフ)" },
                    { value: "system-ui, sans-serif", label: "System UI" },
                  ]}
                />
                <SelectInput
                  label="文字サイズ"
                  value={settings.typography.fontSize}
                  onChange={(v) => updateTypography({ fontSize: v })}
                  options={[
                    { value: "14px", label: "小 (14px)" },
                    { value: "16px", label: "標準 (16px)" },
                    { value: "18px", label: "大 (18px)" },
                    { value: "20px", label: "特大 (20px)" },
                  ]}
                />
                <SelectInput
                  label="行間"
                  value={settings.typography.lineHeight}
                  onChange={(v) => updateTypography({ lineHeight: v })}
                  options={[
                    { value: "1.5", label: "狭い (1.5)" },
                    { value: "1.75", label: "標準 (1.75)" },
                    { value: "2.0", label: "広い (2.0)" },
                  ]}
                />
              </>
            )}

            {/* Layout section */}
            {activeSection === "layout" && (
              <>
                <h3 className="text-sm font-semibold text-gray-900">
                  レイアウト設定
                </h3>
                <SelectInput
                  label="コンテンツ最大幅"
                  value={settings.layout.maxWidth}
                  onChange={(v) => updateLayout({ maxWidth: v })}
                  options={[
                    { value: "640px", label: "狭い (640px)" },
                    { value: "768px", label: "標準 (768px)" },
                    { value: "960px", label: "広い (960px)" },
                    { value: "1200px", label: "ワイド (1200px)" },
                  ]}
                />
                <SelectInput
                  label="ヘッダースタイル"
                  value={settings.layout.headerStyle}
                  onChange={(v) =>
                    updateLayout({
                      headerStyle: v as ThemeLayout["headerStyle"],
                    })
                  }
                  options={[
                    { value: "simple", label: "シンプル" },
                    { value: "centered", label: "中央配置" },
                    { value: "logo-left", label: "ロゴ左寄せ" },
                  ]}
                />
                <SelectInput
                  label="フッタースタイル"
                  value={settings.layout.footerStyle}
                  onChange={(v) =>
                    updateLayout({
                      footerStyle: v as ThemeLayout["footerStyle"],
                    })
                  }
                  options={[
                    { value: "minimal", label: "ミニマル" },
                    { value: "columns", label: "カラム" },
                    { value: "centered", label: "中央配置" },
                  ]}
                />
              </>
            )}
          </div>
        </div>

        {/* Preview (right) */}
        <div className="flex-1 bg-gray-100 p-4 overflow-hidden">
          <div className="bg-white rounded-lg shadow-sm border h-full overflow-hidden">
            <iframe
              ref={iframeRef}
              src="/admin/theme/preview"
              className="w-full h-full border-0"
              title="テーマプレビュー"
              onLoad={handleIframeLoad}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// Reusable input components

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1.5">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border border-gray-300 cursor-pointer p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded text-xs font-mono focus:outline-none focus:ring-1 focus:ring-zinc-500"
          maxLength={7}
        />
      </div>
    </div>
  );
}

function SelectInput({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1.5">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500 bg-white"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
