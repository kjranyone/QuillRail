import { Post, CreatePostParams, UpdatePostParams } from '../models/post';

export interface PostRepository {
  findAll(options?: {
    limit?: number;
    offset?: number;
    status?: 'draft' | 'published' | 'archived';
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<Post[]>;
  findById(id: string): Promise<Post | null>;
  findBySlug(slug: string): Promise<Post | null>;
  create(params: CreatePostParams): Promise<Post>;
  update(id: string, params: UpdatePostParams): Promise<Post | null>;
  delete(id: string): Promise<Post | null>;
  findRelated(postId: string, limit?: number): Promise<Post[]>;
  count(options?: {
    status?: 'draft' | 'published' | 'archived';
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<number>;
}
