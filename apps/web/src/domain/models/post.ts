import { Tag } from './tag';

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: 'draft' | 'published' | 'archived';
  authorId: string;
  publishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  tags?: Tag[];
}

export interface CreatePostParams {
  title: string;
  content: string;
  slug?: string;
  status?: 'draft' | 'published' | 'archived';
  authorId: string;
  publishedAt?: Date | null;
  createdAt?: Date;
  tagNames?: string[];
}

export interface UpdatePostParams {
  title?: string;
  content?: string;
  slug?: string;
  status?: 'draft' | 'published' | 'archived';
  publishedAt?: Date | null;
  updatedAt: Date;
  tagNames?: string[];
}
