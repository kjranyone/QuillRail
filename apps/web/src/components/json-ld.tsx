import { siteConfig } from "@/lib/constants";
import { getCachedThemeSettings } from "@/lib/theme";

export async function JsonLd() {
  const settings = await getCachedThemeSettings();
  const siteName = settings.siteTitle || siteConfig.name;
  const siteDescription = settings.siteDescription || siteConfig.description;

  const organizationData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": siteName,
    "url": siteConfig.url,
    "logo": `${siteConfig.url}/logo.png`,
    "sameAs": [
      siteConfig.links.github,
    ],
  };

  const websiteData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": siteName,
    "url": siteConfig.url,
    "description": siteDescription,
    "publisher": {
      "@type": "Organization",
      "name": siteName,
    },
    "potentialAction": {
      "@type": "SearchAction",
      "target": `${siteConfig.url}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteData) }}
      />
    </>
  );
}
