import { PostRepository } from '@/domain/repositories/post-repository';
import { Post, CreatePostParams, UpdatePostParams } from '@/domain/models/post';
import { db } from '@/db';
import { posts, tags, postsToTags } from '@/db/schema';
import { desc, eq, and, like, or, sql } from 'drizzle-orm';
import { Tag } from '@/domain/models/tag';

export class DrizzlePostRepository implements PostRepository {
  private async syncTags(postId: string, tagNames: string[]) {
    // 1. 全ての既存タグとの紐付けを解除（シンプルにするため）
    await db.delete(postsToTags).where(eq(postsToTags.postId, postId));

    if (!tagNames.length) return;

    for (const name of tagNames) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      
      // 2. タグが存在しなければ作成
      await db.insert(tags).values({
        name,
        slug,
      }).onConflictDoNothing();

      const [tag] = await db.select().from(tags).where(eq(tags.name, name));
      
      // 3. 紐付け
      if (tag) {
        await db.insert(postsToTags).values({
          postId,
          tagId: tag.id,
        }).onConflictDoNothing();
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

  async findAll(options?: {
    limit?: number;
    offset?: number;
    status?: 'draft' | 'published' | 'archived';
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<Post[]> {
    const { limit, offset, status, tagSlug, searchQuery } = options || {};

    const conditions = [];
    if (status) conditions.push(eq(posts.status, status));
    if (searchQuery) {
      conditions.push(
        or(
          like(posts.title, `%${searchQuery}%`),
          like(posts.content, `%${searchQuery}%`)
        )
      );
    }

    if (tagSlug) {
      // タグ絞り込み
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
    
    // 各記事にタグを付与
    const postsWithTags = await Promise.all(
      results.map(async (p) => ({
        ...(p as any),
        tags: await this.getTagsForPost(p.id),
      }))
    );

    return postsWithTags as Post[];
  }

  async count(options?: {
    status?: 'draft' | 'published' | 'archived';
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<number> {
    const { status, tagSlug, searchQuery } = options || {};
    
    const conditions = [];
    if (status) conditions.push(eq(posts.status, status));
    if (searchQuery) {
      conditions.push(
        or(
          like(posts.title, `%${searchQuery}%`),
          like(posts.content, `%${searchQuery}%`)
        )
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
      ...(result as any),
      tags: await this.getTagsForPost(result.id),
    } as Post;
  }

  async findBySlug(slug: string): Promise<Post | null> {
    const result = await db.query.posts.findFirst({
      where: eq(posts.slug, slug),
    });
    if (!result) return null;
    return {
      ...(result as any),
      tags: await this.getTagsForPost(result.id),
    } as Post;
  }

  async create(params: CreatePostParams): Promise<Post> {
    const { tagNames, ...postParams } = params;
    const [result] = await db.insert(posts).values({
      ...postParams,
      slug: postParams.slug || `post-${Date.now()}`,
    } as any).returning();

    if (tagNames) {
      await this.syncTags(result.id, tagNames);
    }

    return this.findById(result.id) as Promise<Post>;
  }

  async update(id: string, params: UpdatePostParams): Promise<Post | null> {
    const { tagNames, ...postParams } = params;
    
    const [result] = await db.update(posts)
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

    await db.delete(posts)
      .where(eq(posts.id, id));
    
    return existing;
  }

  async findRelated(postId: string, limit = 3): Promise<Post[]> {
    // 1. 現在の記事のタグIDを取得
    const tagIdsQuery = db
      .select({ tagId: postsToTags.tagId })
      .from(postsToTags)
      .where(eq(postsToTags.postId, postId));
    
    const tagIdsResults = await tagIdsQuery;
    const tagIds = tagIdsResults.map(r => r.tagId);

    if (tagIds.length === 0) return [];

    // 2. 同じタグを持つ他の記事を検索 (マッチ数が多い順)
    const relatedPostIdsQuery = db
      .select({ 
        postId: postsToTags.postId,
        matchCount: sql<number>`count(*)`
      })
      .from(postsToTags)
      .where(
        and(
          sql`${postsToTags.tagId} IN ${tagIds}`,
          sql`${postsToTags.postId} != ${postId}`
        )
      )
      .groupBy(postsToTags.postId)
      .orderBy(sql`matchCount DESC`, sql`postId DESC`)
      .limit(limit);
    
    const relatedResults = await relatedPostIdsQuery;
    const postIds = relatedResults.map(r => r.postId);

    if (postIds.length === 0) return [];

    // 3. 記事の詳細を取得
    const results = await db.query.posts.findMany({
      where: sql`${posts.id} IN ${postIds}`,
      orderBy: [desc(posts.createdAt)],
    });

    const postsWithTags = await Promise.all(
      results.map(async (p) => ({
        ...(p as any),
        tags: await this.getTagsForPost(p.id),
      }))
    );

    return postsWithTags as Post[];
  }
}
