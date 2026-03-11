import { PostRepository } from '@/domain/repositories/post-repository';
import { CreatePostParams, UpdatePostParams, Post } from '@/domain/models/post';
import { hooks } from '@/lib/plugins';

export class PostUseCases {
  constructor(private postRepository: PostRepository) {}

  async getAllPosts(): Promise<Post[]> {
    const posts = await this.postRepository.findAll();
    return hooks.applyFilters('posts:list', posts);
  }

  async getPostById(id: string): Promise<Post | null> {
    const post = await this.postRepository.findById(id);
    if (!post) return null;
    return hooks.applyFilters('post:get', post);
  }

  async createPost(params: CreatePostParams): Promise<Post> {
    const filteredParams = hooks.applyFilters('post:before_create', params);
    if (filteredParams.status === 'published' && !filteredParams.publishedAt) {
      filteredParams.publishedAt = new Date();
    }
    const newPost = await this.postRepository.create(filteredParams);
    hooks.doAction('post:after_create', newPost);
    return newPost;
  }

  async updatePost(id: string, params: UpdatePostParams): Promise<Post | null> {
    const filteredParams = hooks.applyFilters('post:before_update', params, id);
    if (filteredParams.status === 'published' && !filteredParams.publishedAt) {
      filteredParams.publishedAt = new Date();
    }
    const updatedPost = await this.postRepository.update(id, filteredParams);
    if (!updatedPost) return null;
    hooks.doAction('post:after_update', updatedPost);
    return updatedPost;
  }

  async deletePost(id: string): Promise<void> {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      throw new Error('Post not found');
    }
    hooks.doAction('post:before_delete', id);
    const deletedPost = await this.postRepository.delete(id);
    if (deletedPost) {
      hooks.doAction('post:after_delete', deletedPost);
    }
  }
}
