import { useCases } from "@/lib/usecases";
import { getCachedThemeSettings } from "@/lib/theme";
import { siteConfig } from "@/lib/constants";
import { stripHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getCachedThemeSettings();

  const siteTitle = settings.siteTitle || siteConfig.name;
  const siteDescription = settings.siteDescription || siteConfig.description;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || siteConfig.url;

  const posts = await useCases.post.getAllPosts({
    status: "published",
    limit: 20,
  });

  const rssItems = await Promise.all(
    posts.map(async (post) => {
      const description = (await stripHtml(post.content)).substring(0, 200) + "...";
      return `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${baseUrl}/posts/${post.slug}</link>
      <guid isPermaLink="true">${baseUrl}/posts/${post.slug}</guid>
      <pubDate>${post.publishedAt ? post.publishedAt.toUTCString() : post.createdAt.toUTCString()}</pubDate>
      <description><![CDATA[${description}]]></description>
      ${post.tags ? post.tags.map((t) => `<category><![CDATA[${t.name}]]></category>`).join("") : ""}
    </item>`;
    }),
  );

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title><![CDATA[${siteTitle}]]></title>
    <link>${baseUrl}</link>
    <description><![CDATA[${siteDescription}]]></description>
    <language>ja</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${rssItems.join("")}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "s-maxage=3600, stale-while-revalidate",
    },
  });
}
