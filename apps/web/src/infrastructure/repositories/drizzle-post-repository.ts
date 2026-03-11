import { PostRepository } from '@/domain/repositories/post-repository';
import { Post, CreatePostParams, UpdatePostParams } from '@/domain/models/post';
import { db } from '@/db';
import { posts } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';

export class DrizzlePostRepository implements PostRepository {
  async findAll(limit?: number, offset?: number): Promise<Post[]> {
    const results = await db.query.posts.findMany({
      orderBy: [desc(posts.createdAt)],
      limit,
      offset,
    });
    return results as Post[];
  }

  async findById(id: string): Promise<Post | null> {
    const result = await db.query.posts.findFirst({
      where: eq(posts.id, id),
    });
    return (result as Post) || null;
  }

  async findBySlug(slug: string): Promise<Post | null> {
    const result = await db.query.posts.findFirst({
      where: eq(posts.slug, slug),
    });
    return (result as Post) || null;
  }

  async create(params: CreatePostParams): Promise<Post> {
    const [result] = await db.insert(posts).values({
      ...params,
      slug: params.slug || `post-${Date.now()}`,
    } as any).onConflictDoNothing().returning();
    return result as Post;
  }

  async update(id: string, params: UpdatePostParams): Promise<Post | null> {
    const [result] = await db.update(posts)
      .set(params)
      .where(eq(posts.id, id))
      .returning();
    return (result as Post) || null;
  }

  async delete(id: string): Promise<Post | null> {
    const [result] = await db.delete(posts)
      .where(eq(posts.id, id))
      .returning();
    return (result as Post) || null;
  }
}
