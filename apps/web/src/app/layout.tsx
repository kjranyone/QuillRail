import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { hooks, registerPlugins } from "@/lib/plugins";
import { allPlugins } from "@/plugins";
import { siteConfig } from "@/lib/constants";
import { JsonLd } from "@/components/json-ld";
import { ThemeStyle } from "@/components/theme-style";
import { getCachedThemeSettings } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Initialize plugins for UI layer
registerPlugins(allPlugins);

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedThemeSettings();
  
  const baseMetadata: Metadata = {
    title: {
      default: settings.siteTitle || siteConfig.name,
      template: `%s | ${settings.siteTitle || siteConfig.name}`,
    },
    description: settings.siteDescription || siteConfig.description,
    keywords: [
      "Blog",
      "Editor",
      "Publishing",
      "Edge Computing",
      "Next.js",
      "QuillRail",
    ],
    authors: [
      {
        name: siteConfig.author,
        url: siteConfig.links.github,
      },
    ],
    creator: siteConfig.author,
    openGraph: {
      type: "website",
      locale: "ja_JP",
      url: siteConfig.url,
      title: settings.siteTitle || siteConfig.name,
      description: settings.siteDescription || siteConfig.description,
      siteName: settings.siteTitle || siteConfig.name,
      images: [
        {
          url: `/api/og?title=${encodeURIComponent(settings.siteTitle || siteConfig.name)}`,
          width: 1200,
          height: 630,
          alt: settings.siteTitle || siteConfig.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.siteTitle || siteConfig.name,
      description: settings.siteDescription || siteConfig.description,
      images: [`/api/og?title=${encodeURIComponent(settings.siteTitle || siteConfig.name)}`],
      creator: "@quillrail", 
    },
    icons: {
      icon: "/favicon.ico",
      shortcut: "/favicon-16x16.png",
      apple: "/apple-touch-icon.png",
    },
    manifest: `${siteConfig.url}/site.webmanifest`,
    alternates: {
      types: {
        "application/rss+xml": `${siteConfig.url}/rss.xml`,
      },
    },
    robots: {
      index: true,
      follow: true,
    },
  };

  return await hooks.applyFilters("layout:metadata", baseMetadata);
}

async function Footer() {
  await hooks.doAction("layout:footer");
  return null;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const bodyClass = await hooks.applyFilters("layout:body_class", "antialiased");

  return (
    <html lang="ja">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${bodyClass}`}
      >
        <ThemeStyle />
        <JsonLd />
        {children}
        <Footer />
      </body>
    </html>
  );
}
