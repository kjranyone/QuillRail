import { PostRepository } from "@/domain/repositories/post-repository";
import { Post, CreatePostParams, UpdatePostParams } from "@/domain/models/post";
import { db } from "@/db";
import { posts, tags, postsToTags } from "@/db/schema";
import { desc, eq, and, or, sql, inArray } from "drizzle-orm";
import { Tag } from "@/domain/models/tag";

function escapeLikePattern(str: string): string {
  return str.replace(/[%_\\]/g, "\\$&");
}

export class DrizzlePostRepository implements PostRepository {
  private async syncTags(postId: string, tagNames: string[]) {
    await db.delete(postsToTags).where(eq(postsToTags.postId, postId));

    if (!tagNames.length) return;

    for (const name of tagNames) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      await db
        .insert(tags)
        .values({
          name,
          slug,
        })
        .onConflictDoNothing();

      const [tag] = await db.select().from(tags).where(eq(tags.name, name));

      if (tag) {
        await db
          .insert(postsToTags)
          .values({
            postId,
            tagId: tag.id,
          })
          .onConflictDoNothing();
      }
    }
  }

  private async getTagsForPost(postId: string): Promise<Tag[]> {
    const results = await db
      .select({
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
        createdAt: tags.createdAt,
      })
      .from(tags)
      .innerJoin(postsToTags, eq(tags.id, postsToTags.tagId))
      .where(eq(postsToTags.postId, postId));

    return results as Tag[];
  }

  private async getTagsForPosts(
    postIds: string[],
  ): Promise<Map<string, Tag[]>> {
    if (postIds.length === 0) return new Map();

    const results = await db
      .select({
        postId: postsToTags.postId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
        createdAt: tags.createdAt,
      })
      .from(tags)
      .innerJoin(postsToTags, eq(tags.id, postsToTags.tagId))
      .where(inArray(postsToTags.postId, postIds));

    const map = new Map<string, Tag[]>();
    for (const row of results) {
      const existing = map.get(row.postId) || [];
      existing.push({
        id: row.id,
        name: row.name,
        slug: row.slug,
        createdAt: row.createdAt,
      });
      map.set(row.postId, existing);
    }
    return map;
  }

  async findAll(options?: {
    limit?: number;
    offset?: number;
    status?: "draft" | "published" | "archived";
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<Post[]> {
    const { limit, offset, status, tagSlug, searchQuery } = options || {};

    const conditions = [];
    if (status) conditions.push(eq(posts.status, status));
    if (searchQuery) {
      const escaped = escapeLikePattern(searchQuery);
      conditions.push(
        or(
          sql`${posts.title} LIKE ${`%${escaped}%`} ESCAPE '\\'`,
          sql`${posts.content} LIKE ${`%${escaped}%`} ESCAPE '\\'`,
        ),
      );
    }

    if (tagSlug) {
      const subquery = db
        .select({ postId: postsToTags.postId })
        .from(postsToTags)
        .innerJoin(tags, eq(postsToTags.tagId, tags.id))
        .where(eq(tags.slug, tagSlug));

      conditions.push(sql`${posts.id} IN ${subquery}`);
    }

    const finalQuery = db.query.posts.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(posts.createdAt)],
      limit,
      offset,
    });

    const results = await finalQuery;

    const postIds = results.map((p) => p.id);
    const tagsMap = await this.getTagsForPosts(postIds);

    return results.map((p) => ({
      ...p,
      tags: tagsMap.get(p.id) || [],
    })) as Post[];
  }

  async count(options?: {
    status?: "draft" | "published" | "archived";
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<number> {
    const { status, tagSlug, searchQuery } = options || {};

    const conditions = [];
    if (status) conditions.push(eq(posts.status, status));
    if (searchQuery) {
      const escaped = escapeLikePattern(searchQuery);
      conditions.push(
        or(
          sql`${posts.title} LIKE ${`%${escaped}%`} ESCAPE '\\'`,
          sql`${posts.content} LIKE ${`%${escaped}%`} ESCAPE '\\'`,
        ),
      );
    }

    if (tagSlug) {
      const subquery = db
        .select({ postId: postsToTags.postId })
        .from(postsToTags)
        .innerJoin(tags, eq(postsToTags.tagId, tags.id))
        .where(eq(tags.slug, tagSlug));
      conditions.push(sql`${posts.id} IN ${subquery}`);
    }

    const [result] = await db
      .select({ value: sql<number>`count(*)` })
      .from(posts)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return result?.value || 0;
  }

  async findById(id: string): Promise<Post | null> {
    const result = await db.query.posts.findFirst({
      where: eq(posts.id, id),
    });
    if (!result) return null;
    return {
      ...result,
      tags: await this.getTagsForPost(result.id),
    } as Post;
  }

  async findBySlug(slug: string): Promise<Post | null> {
    const result = await db.query.posts.findFirst({
      where: eq(posts.slug, slug),
    });
    if (!result) return null;
    return {
      ...result,
      tags: await this.getTagsForPost(result.id),
    } as Post;
  }

  async create(params: CreatePostParams): Promise<Post> {
    const { tagNames, ...postParams } = params;
    type PostInsert = typeof posts.$inferInsert;
    const [result] = await db
      .insert(posts)
      .values({
        ...postParams,
        slug: postParams.slug || `post-${Date.now()}`,
      } as PostInsert)
      .returning();

    if (tagNames) {
      await this.syncTags(result.id, tagNames);
    }

    const post = await this.findById(result.id);
    if (!post) {
      throw new Error("Failed to create post: could not retrieve after insert");
    }
    return post;
  }

  async update(id: string, params: UpdatePostParams): Promise<Post | null> {
    const { tagNames, ...postParams } = params;

    const [result] = await db
      .update(posts)
      .set(postParams)
      .where(eq(posts.id, id))
      .returning();

    if (!result) return null;

    if (tagNames) {
      await this.syncTags(result.id, tagNames);
    }

    return this.findById(id);
  }

  async delete(id: string): Promise<Post | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    await db.delete(posts).where(eq(posts.id, id));

    return existing;
  }

  async findRelated(postId: string, limit = 3): Promise<Post[]> {
    const tagIdsQuery = db
      .select({ tagId: postsToTags.tagId })
      .from(postsToTags)
      .where(eq(postsToTags.postId, postId));

    const tagIdsResults = await tagIdsQuery;
    const tagIds = tagIdsResults.map((r) => r.tagId);

    if (tagIds.length === 0) return [];

    // Fetch extra candidates to compensate for draft/archived posts
    // that will be filtered out by the published status check below.
    const candidateLimit = limit * 3;

    const relatedPostIdsQuery = db
      .select({
        postId: postsToTags.postId,
        matchCount: sql<number>`count(*)`,
      })
      .from(postsToTags)
      .where(
        and(
          inArray(postsToTags.tagId, tagIds),
          sql`${postsToTags.postId} != ${postId}`,
        ),
      )
      .groupBy(postsToTags.postId)
      .orderBy(sql`matchCount DESC`, sql`postId DESC`)
      .limit(candidateLimit);

    const relatedResults = await relatedPostIdsQuery;
    const postIds = relatedResults.map((r) => r.postId);

    if (postIds.length === 0) return [];

    const results = await db.query.posts.findMany({
      where: and(inArray(posts.id, postIds), eq(posts.status, "published")),
      orderBy: [desc(posts.createdAt)],
      limit,
    });

    const tagsMap = await this.getTagsForPosts(results.map((p) => p.id));

    return results.map((p) => ({
      ...p,
      tags: tagsMap.get(p.id) || [],
    })) as Post[];
  }
}
