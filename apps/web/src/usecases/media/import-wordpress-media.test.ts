import { describe, it, expect, vi, beforeEach } from "vitest";
import { ImportWordPressMediaUseCase } from "./import-wordpress-media";

const mockR2Bucket = {
  put: vi.fn().mockResolvedValue(undefined),
} as any;

const sampleWxrWithMedia = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:wfw="http://wellformedweb.org/CommentAPI/"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:wp="http://wordpress.org/export/1.2/"
>
<channel>
  <title>Test Blog</title>
  <link>http://example.com</link>
  <description>Test blog</description>
  <pubDate>Tue, 03 Mar 2026 05:00:00 +0000</pubDate>
  <language>ja</language>
  <wp:wxr_version>1.2</wp:wxr_version>
  <item>
    <title>Test Image</title>
    <link>http://example.com/test-image/</link>
    <pubDate>Tue, 03 Mar 2026 05:00:00 +0000</pubDate>
    <dc:creator><![CDATA[admin]]></dc:creator>
    <guid isPermaLink="false">http://example.com/wp-content/uploads/2026/03/test-image.jpg</guid>
    <description></description>
    <content:encoded><![CDATA[]]></content:encoded>
    <excerpt:encoded><![CDATA[]]></excerpt:encoded>
    <wp:post_id>100</wp:post_id>
    <wp:post_date><![CDATA[2026-03-03 05:00:00]]></wp:post_date>
    <wp:post_date_gmt><![CDATA[2026-03-03 05:00:00]]></wp:post_date_gmt>
    <wp:comment_status><![CDATA[open]]></wp:comment_status>
    <wp:ping_status><![CDATA[open]]></wp:ping_status>
    <wp:post_name><![CDATA[test-image]]></wp:post_name>
    <wp:status><![CDATA[inherit]]></wp:status>
    <wp:post_parent>0</wp:post_parent>
    <wp:menu_order>0</wp:menu_order>
    <wp:post_type><![CDATA[attachment]]></wp:post_type>
    <wp:post_mime_type><![CDATA[image/jpeg]]></wp:post_mime_type>
    <wp:attachment_url><![CDATA[http://example.com/wp-content/uploads/2026/03/test-image.jpg]]></wp:attachment_url>
  </item>
  <item>
    <title>Hello World</title>
    <link>http://example.com/hello-world/</link>
    <pubDate>Tue, 03 Mar 2026 06:00:00 +0000</pubDate>
    <dc:creator><![CDATA[admin]]></dc:creator>
    <guid isPermaLink="false">http://example.com/?p=1</guid>
    <description></description>
    <content:encoded><![CDATA[<img src="http://example.com/wp-content/uploads/2026/03/test-image.jpg" alt="Test image in post" />]]></content:encoded>
    <excerpt:encoded><![CDATA[]]></excerpt:encoded>
    <wp:post_id>1</wp:post_id>
    <wp:post_date><![CDATA[2026-03-03 06:00:00]]></wp:post_date>
    <wp:post_date_gmt><![CDATA[2026-03-03 06:00:00]]></wp:post_date_gmt>
    <wp:comment_status><![CDATA[open]]></wp:comment_status>
    <wp:ping_status><![CDATA[open]]></wp:ping_status>
    <wp:post_name><![CDATA[hello-world]]></wp:post_name>
    <wp:status><![CDATA[publish]]></wp:status>
    <wp:post_parent>0</wp:post_parent>
    <wp:menu_order>0</wp:menu_order>
    <wp:post_type><![CDATA[post]]></wp:post_type>
    <wp:post_password><![CDATA[]]></wp:post_password>
    <wp:is_sticky>0</wp:is_sticky>
  </item>
</channel>
</rss>`;

describe("ImportWordPressMediaUseCase", () => {
  let useCase: ImportWordPressMediaUseCase;

  beforeEach(() => {
    useCase = new ImportWordPressMediaUseCase(
      mockR2Bucket,
      "https://cdn.example.com",
    );
  });

  describe("parseMediaFromWxr", () => {
    it("should parse image attachments from WXR", async () => {
      const items = await useCase.parseMediaFromWxr(sampleWxrWithMedia);
      expect(items).toHaveLength(1);
      expect(items[0].mimeType).toBe("image/jpeg");
      expect(items[0].url).toContain("test-image.jpg");
      expect(items[0].postId).toBe("100");
    });

    it("should return empty array for WXR without attachments", async () => {
      const wxrWithoutMedia = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>Test Blog</title>
  <item>
    <title>Test Post</title>
    <wp:post_type><![CDATA[post]]></wp:post_type>
  </ </item>
</channel>
</rss>`;
      const items = await useCase.parseMediaFromWxr(wxrWithoutMedia);
      expect(items).toHaveLength(0);
      expect(items).toEqual([]);
    });
  });

  describe("replaceUrlsInContent", () => {
    it("should replace URLs in content", () => {
      const content = '<img src="http://example.com/old-image.jpg" alt="test">';
      const urlMappings = new Map([
        [
          "http://example.com/old-image.jpg",
          "https://cdn.example.com/new-image.jpg",
        ],
      ]);
      const result = useCase.replaceUrlsInContent(content, urlMappings);
      expect(result).toBe(
        '<img src="https://cdn.example.com/new-image.jpg" alt="test">',
      );
    });

    it("should handle multiple URLs", () => {
      const content = `
        <img src="http://example.com/image1.jpg">
        <img src="http://example.com/image2.jpg">
      `;
      const urlMappings = new Map([
        ["http://example.com/image1.jpg", "https://cdn.example.com/new1.jpg"],
        ["http://example.com/image2.jpg", "https://cdn.example.com/new2.jpg"],
      ]);
      const result = useCase.replaceUrlsInContent(content, urlMappings);
      expect(result).toContain("https://cdn.example.com/new1.jpg");
      expect(result).toContain("https://cdn.example.com/new2.jpg");
    });
  });
});
