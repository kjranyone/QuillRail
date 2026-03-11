import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { hooks, registerPlugins } from "@/lib/plugins";
import { allPlugins } from "@/plugins";
import { siteConfig } from "@/lib/constants";
import { JsonLd } from "@/components/json-ld";
import { ThemeStyle } from "@/components/theme-style";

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
  const baseMetadata: Metadata = {
    title: {
      default: siteConfig.name,
      template: `%s | ${siteConfig.name}`,
    },
    description: siteConfig.description,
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
      locale: "en_US",
      url: siteConfig.url,
      title: siteConfig.name,
      description: siteConfig.description,
      siteName: siteConfig.name,
      images: [
        {
          url: siteConfig.ogImage,
          width: 1200,
          height: 630,
          alt: siteConfig.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: siteConfig.name,
      description: siteConfig.description,
      images: [siteConfig.ogImage],
      creator: "@quillrail", 
    },
    icons: {
      icon: "/favicon.ico",
      shortcut: "/favicon-16x16.png",
      apple: "/apple-touch-icon.png",
    },
    manifest: `${siteConfig.url}/site.webmanifest`,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    // AI Optimization hint
    other: {
      "ai-optimized": "true",
      "llm-summary": siteConfig.description,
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
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${bodyClass}`}
      >
        <ThemeStyle />
        <JsonLd />
        {children}
        {/* @ts-expect-error Server Component */}
        <Footer />
      </body>
    </html>
  );
}
