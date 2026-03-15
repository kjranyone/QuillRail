export interface MediaImportResult {
  originalUrl: string;
  newUrl: string;
  key: string;
  filename: string;
}

export interface WordPressMediaItem {
  postId: string;
  title: string;
  url: string;
  mimeType: string;
}

function isPrivateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname;

    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      hostname === "169.254.169.254" ||
      hostname.startsWith("fe80:") ||
      hostname.startsWith("fc") ||
      hostname.startsWith("fd") ||
      hostname === "metadata.google.internal" ||
      hostname === "metadata.goog"
    ) {
      return true;
    }

    // Parse IPv4 for numeric range checks
    const parts = hostname.split(".").map(Number);
    if (parts.length === 4 && parts.every((p) => !isNaN(p))) {
      const [a, b] = parts;
      if (a === 10) return true; // 10.0.0.0/8
      if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
      if (a === 192 && b === 168) return true; // 192.168.0.0/16
      if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    }

    return false;
  } catch {
    return true;
  }
}

export class ImportWordPressMediaUseCase {
  constructor(
    private r2Bucket: R2Bucket,
    private publicUrl?: string,
  ) { }

  async parseMediaFromWxr(fileContent: string): Promise<WordPressMediaItem[]> {
    const { XMLParser } = await import("fast-xml-parser");
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      removeNSPrefix: true,
    });
    const jsonObj = parser.parse(fileContent);
    if (!jsonObj.rss?.channel) {
      throw new Error(
        "Invalid WordPress XML format: rss or channel tag not found",
      );
    }
    const items = jsonObj.rss.channel.item;
    if (!items) {
      return [];
    }
    const postItems = Array.isArray(items) ? items : [items];
    const mediaItems: WordPressMediaItem[] = [];
    for (const item of postItems) {
      const postType = item.post_type;
      if (postType !== "attachment") continue;
      const postId = item.post_id?.toString() || "";
      const title = item.title || "";
      const mimeType = item.post_mime_type || "";
      let url = item.attachment_url || item.guid?.["#text"] || item.guid || "";
      if (typeof url === "object") {
        url = url["#text"] || "";
      }
      if (url && mimeType.startsWith("image/")) {
        mediaItems.push({
          postId,
          title,
          url,
          mimeType,
        });
      }
    }
    return mediaItems;
  }

  async downloadAndUpload(
    mediaItem: WordPressMediaItem,
  ): Promise<MediaImportResult | null> {
    try {
      if (mediaItem.url.startsWith("data:") || isPrivateUrl(mediaItem.url)) {
        console.error(`Skipping potentially dangerous URL: ${mediaItem.url}`);
        return null;
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(mediaItem.url);
      } catch {
        return null;
      }

      if (parsedUrl.protocol !== "https:") {
        console.error(`Skipping non-HTTPS URL: ${mediaItem.url}`);
        return null;
      }

      const response = await fetch(mediaItem.url);
      if (!response.ok) {
        console.error(`Failed to download: ${mediaItem.url}`);
        return null;
      }
      const extension = this.getExtension(mediaItem.url, mediaItem.mimeType);
      const timestamp = Date.now();
      const safeFilename = mediaItem.title
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "-")
        .substring(0, 50);
      const key = `wordpress-import/${timestamp}-${mediaItem.postId}-${safeFilename}.${extension}`;
      const blob = await response.blob();
      await this.r2Bucket.put(key, blob.stream(), {
        httpMetadata: { contentType: mediaItem.mimeType },
      });
      const newUrl = this.publicUrl
        ? `${this.publicUrl}/${key}`
        : `/api/file/${key}`;
      return {
        originalUrl: mediaItem.url,
        newUrl,
        key,
        filename: mediaItem.title,
      };
    } catch (error) {
      console.error(`Error importing media: ${mediaItem.url}`, error);
      return null;
    }
  }

  async importAll(fileContent: string): Promise<MediaImportResult[]> {
    const mediaItems = await this.parseMediaFromWxr(fileContent);
    const results: MediaImportResult[] = [];
    for (const item of mediaItems) {
      const result = await this.downloadAndUpload(item);
      if (result) {
        results.push(result);
      }
    }
    return results;
  }

  private getExtension(url: string, mimeType: string): string {
    const mimeExtensions: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/gif": "gif",
      "image/webp": "webp",
    };
    if (mimeExtensions[mimeType]) {
      return mimeExtensions[mimeType];
    }
    const urlExt = url.split(".").pop()?.split("?")[0];
    if (urlExt && urlExt.length >= 2 && urlExt.length <= 4) {
      return urlExt;
    }
    return "jpg";
  }

  replaceUrlsInContent(
    content: string,
    urlMappings: Map<string, string>,
  ): string {
    let updatedContent = content;
    for (const [originalUrl, newUrl] of urlMappings) {
      try {
        const escaped = originalUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        updatedContent = updatedContent.replace(
          new RegExp(escaped, "g"),
          newUrl,
        );
      } catch (e) {
        console.error(`Failed to replace URL: ${originalUrl}`, e);
      }
    }
    return updatedContent;
  }
}
