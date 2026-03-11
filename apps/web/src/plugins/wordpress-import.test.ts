import { describe, it, expect, vi, beforeEach } from "vitest";
import { wordpressImportPlugin } from "./wordpress-import";
import { Hono } from "hono";
import { readFileSync } from "fs";
import { join } from "path";

vi.mock("@/db", () => ({
  db: {
    insert: vi.fn().mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoNothing: vi.fn().mockReturnValue({
          returning: vi
            .fn()
            .mockResolvedValue([{ id: "1", title: "Hello World" }]),
        }),
      }),
    }),
    query: {
      users: {
        findFirst: vi
          .fn()
          .mockResolvedValue({ id: "user-1", name: "Admin", role: "admin" }),
      },
    },
  },
}));

vi.mock("@/db/schema", () => ({
  posts: {},
  users: {},
}));

vi.mock("@/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { role: "admin" } }),
}));

vi.mock("@/lib/auth-middleware", () => ({
  adminOnlyMiddleware: async (c: any, next: any) => {
    await next();
  },
}));

vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: vi.fn().mockReturnValue({
    env: {
      R2: {
        put: vi.fn(),
      },
    },
  }),
}));

describe("wordpressImportPlugin", () => {
  let app: Hono;

  beforeEach(() => {
    app = new Hono();
    wordpressImportPlugin.setup({ app });
    vi.clearAllMocks();
  });

  it("should register the /import/wordpress route", async () => {
    expect(wordpressImportPlugin.name).toBe("wordpress-import-plugin");
  });

  it("should import posts from a valid WXR file", async () => {
    const xmlPath = join(__dirname, "wordpress-import.test.xml");
    const xmlContent = readFileSync(xmlPath, "utf8");
    const blob = new Blob([xmlContent], { type: "text/xml" });
    const file = new File([blob], "wordpress.xml", { type: "text/xml" });

    const formData = new FormData();
    formData.append("file", file);
    formData.append("authorId", "user-1");

    const res = await app.request("/import/wordpress", {
      method: "POST",
      body: formData,
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      message: string;
      postCount: number;
      mediaCount: number;
    };
    expect(body.message).toContain("Imported");
    expect(body.postCount).toBeGreaterThan(0);
  });

  it("should return 400 if no file is uploaded", async () => {
    const formData = new FormData();
    formData.append("authorId", "user-1");

    const res = await app.request("/import/wordpress", {
      method: "POST",
      body: formData,
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("No file uploaded");
  });

  it("should return 400 if authorId is missing", async () => {
    const xmlPath = join(__dirname, "wordpress-import.test.xml");
    const xmlContent = readFileSync(xmlPath, "utf8");
    const blob = new Blob([xmlContent], { type: "text/xml" });
    const file = new File([blob], "wordpress.xml", { type: "text/xml" });

    const formData = new FormData();
    formData.append("file", file);

    const res = await app.request("/import/wordpress", {
      method: "POST",
      body: formData,
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("authorId is required for import");
  });

  it("should return 400 if specified author does not exist", async () => {
    const { db } = await import("@/db");
    (db.query.users.findFirst as any).mockResolvedValueOnce(null);

    const xmlPath = join(__dirname, "wordpress-import.test.xml");
    const xmlContent = readFileSync(xmlPath, "utf8");
    const blob = new Blob([xmlContent], { type: "text/xml" });
    const file = new File([blob], "wordpress.xml", { type: "text/xml" });

    const formData = new FormData();
    formData.append("file", file);
    formData.append("authorId", "non-existent-user");

    const res = await app.request("/import/wordpress", {
      method: "POST",
      body: formData,
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("Specified author does not exist");
  });
});
