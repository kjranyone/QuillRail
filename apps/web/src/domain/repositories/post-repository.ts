import { Post, CreatePostParams, UpdatePostParams } from '../models/post';

export interface PostRepository {
  findAll(limit?: number, offset?: number): Promise<Post[]>;
  findById(id: string): Promise<Post | null>;
  findBySlug(slug: string): Promise<Post | null>;
  create(params: CreatePostParams): Promise<Post>;
  update(id: string, params: UpdatePostParams): Promise<Post | null>;
  delete(id: string): Promise<Post | null>;
}
