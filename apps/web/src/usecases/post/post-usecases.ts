import { PostRepository } from '@/domain/repositories/post-repository';
import { CreatePostParams, UpdatePostParams, Post } from '@/domain/models/post';
import { hooks } from '@/lib/plugins';

export class PostUseCases {
  constructor(private postRepository: PostRepository) {}

  async getAllPosts(options?: {
    limit?: number;
    offset?: number;
    status?: 'draft' | 'published' | 'archived';
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<Post[]> {
    const posts = await this.postRepository.findAll(options);
    return await hooks.applyFilters('posts:list', posts);
  }

  async countPosts(options?: {
    status?: 'draft' | 'published' | 'archived';
    tagSlug?: string;
    searchQuery?: string;
  }): Promise<number> {
    return await this.postRepository.count(options);
  }

  async getPostById(id: string): Promise<Post | null> {
    const post = await this.postRepository.findById(id);
    if (!post) return null;
    return await hooks.applyFilters('post:get', post);
  }

  async getPostBySlug(slug: string): Promise<Post | null> {
    const post = await this.postRepository.findBySlug(slug);
    if (!post) return null;
    return await hooks.applyFilters('post:get', post);
  }

  async getRelatedPosts(postId: string, limit?: number): Promise<Post[]> {
    const related = await this.postRepository.findRelated(postId, limit);
    return await hooks.applyFilters('posts:related', related, postId);
  }

  async createPost(params: CreatePostParams): Promise<Post> {
    const filteredParams = await hooks.applyFilters('post:before_create', params);
    if (filteredParams.status === 'published' && !filteredParams.publishedAt) {
      filteredParams.publishedAt = new Date();
    }
    const newPost = await this.postRepository.create(filteredParams);
    await hooks.doAction('post:after_create', newPost);
    return newPost;
  }

  async updatePost(id: string, params: UpdatePostParams): Promise<Post | null> {
    const filteredParams = await hooks.applyFilters('post:before_update', params, id);
    if (filteredParams.status === 'published' && !filteredParams.publishedAt) {
      filteredParams.publishedAt = new Date();
    }
    const updatedPost = await this.postRepository.update(id, filteredParams);
    if (!updatedPost) return null;
    await hooks.doAction('post:after_update', updatedPost);
    return updatedPost;
  }

  async deletePost(id: string): Promise<void> {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      throw new Error('Post not found');
    }
    await hooks.doAction('post:before_delete', id);
    const deletedPost = await this.postRepository.delete(id);
    if (deletedPost) {
      await hooks.doAction('post:after_delete', deletedPost);
    }
  }
}
