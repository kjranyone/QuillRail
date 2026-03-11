import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PostUseCases } from './post-usecases'
import { PostRepository } from '@/domain/repositories/post-repository'
import { Post, CreatePostParams, UpdatePostParams } from '@/domain/models/post'
import { hooks } from '@/lib/plugins'

function createMockPostRepository(): PostRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  }
}

const mockPost: Post = {
  id: 'post-1',
  title: 'Test Post',
  slug: 'test-post',
  content: 'Hello World',
  status: 'draft',
  authorId: 'user-1',
  publishedAt: null,
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
}

describe('PostUseCases', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('getAllPosts', () => {
    it('記事一覧を取得し posts:list フィルターを適用する', async () => {
      const repo = createMockPostRepository()
      const posts = [mockPost]
      ;(repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue(posts)
      const spy = vi.spyOn(hooks, 'applyFilters').mockReturnValue(posts)
      const useCases = new PostUseCases(repo)

      const result = await useCases.getAllPosts()

      expect(repo.findAll).toHaveBeenCalled()
      expect(spy).toHaveBeenCalledWith('posts:list', posts)
      expect(result).toEqual(posts)
    })
  })

  describe('getPostById', () => {
    it('IDで記事を取得し post:get フィルターを適用する', async () => {
      const repo = createMockPostRepository()
      ;(repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockPost)
      const spy = vi.spyOn(hooks, 'applyFilters').mockReturnValue(mockPost)
      const useCases = new PostUseCases(repo)

      const result = await useCases.getPostById('post-1')

      expect(repo.findById).toHaveBeenCalledWith('post-1')
      expect(spy).toHaveBeenCalledWith('post:get', mockPost)
      expect(result).toEqual(mockPost)
    })

    it('存在しない記事の場合nullを返す', async () => {
      const repo = createMockPostRepository()
      ;(repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null)
      const useCases = new PostUseCases(repo)

      const result = await useCases.getPostById('nonexistent')

      expect(result).toBeNull()
    })
  })

  describe('createPost', () => {
    it('記事を作成し post:before_create フィルターと post:after_create アクションを実行する', async () => {
      const repo = createMockPostRepository()
      const params: CreatePostParams = {
        title: 'New Post',
        content: 'Content',
        authorId: 'user-1',
      }
      const createdPost: Post = { ...mockPost, title: 'New Post', content: 'Content' }
      ;(repo.create as ReturnType<typeof vi.fn>).mockResolvedValue(createdPost)
      const filterSpy = vi.spyOn(hooks, 'applyFilters').mockReturnValue(params)
      const actionSpy = vi.spyOn(hooks, 'doAction')
      const useCases = new PostUseCases(repo)

      const result = await useCases.createPost(params)

      expect(filterSpy).toHaveBeenCalledWith('post:before_create', params)
      expect(repo.create).toHaveBeenCalledWith(params)
      expect(actionSpy).toHaveBeenCalledWith('post:after_create', createdPost)
      expect(result).toEqual(createdPost)
    })

    it('status が published の場合 publishedAt を自動設定する', async () => {
      const repo = createMockPostRepository()
      const params: CreatePostParams = {
        title: 'Published Post',
        content: 'Content',
        authorId: 'user-1',
        status: 'published',
      }
      const createdPost: Post = { ...mockPost, status: 'published', publishedAt: new Date() }
      ;(repo.create as ReturnType<typeof vi.fn>).mockResolvedValue(createdPost)
      vi.spyOn(hooks, 'applyFilters').mockReturnValue({ ...params })
      vi.spyOn(hooks, 'doAction')
      const useCases = new PostUseCases(repo)

      await useCases.createPost(params)

      const createCall = (repo.create as ReturnType<typeof vi.fn>).mock.calls[0][0]
      expect(createCall.publishedAt).toBeInstanceOf(Date)
    })

    it('status が draft の場合 publishedAt を設定しない', async () => {
      const repo = createMockPostRepository()
      const params: CreatePostParams = {
        title: 'Draft Post',
        content: 'Content',
        authorId: 'user-1',
        status: 'draft',
      }
      ;(repo.create as ReturnType<typeof vi.fn>).mockResolvedValue(mockPost)
      vi.spyOn(hooks, 'applyFilters').mockReturnValue({ ...params })
      vi.spyOn(hooks, 'doAction')
      const useCases = new PostUseCases(repo)

      await useCases.createPost(params)

      const createCall = (repo.create as ReturnType<typeof vi.fn>).mock.calls[0][0]
      expect(createCall.publishedAt).toBeUndefined()
    })
  })

  describe('updatePost', () => {
    it('記事を更新し post:before_update フィルターと post:after_update アクションを実行する', async () => {
      const repo = createMockPostRepository()
      const params: UpdatePostParams = {
        title: 'Updated Title',
        updatedAt: new Date(),
      }
      const updatedPost: Post = { ...mockPost, title: 'Updated Title' }
      ;(repo.update as ReturnType<typeof vi.fn>).mockResolvedValue(updatedPost)
      const filterSpy = vi.spyOn(hooks, 'applyFilters').mockReturnValue(params)
      const actionSpy = vi.spyOn(hooks, 'doAction')
      const useCases = new PostUseCases(repo)

      const result = await useCases.updatePost('post-1', params)

      expect(filterSpy).toHaveBeenCalledWith('post:before_update', params, 'post-1')
      expect(repo.update).toHaveBeenCalledWith('post-1', params)
      expect(actionSpy).toHaveBeenCalledWith('post:after_update', updatedPost)
      expect(result).toEqual(updatedPost)
    })

    it('存在しない記事の更新はnullを返す', async () => {
      const repo = createMockPostRepository()
      const params: UpdatePostParams = { title: 'Updated', updatedAt: new Date() }
      ;(repo.update as ReturnType<typeof vi.fn>).mockResolvedValue(null)
      vi.spyOn(hooks, 'applyFilters').mockReturnValue(params)
      const useCases = new PostUseCases(repo)

      const result = await useCases.updatePost('nonexistent', params)

      expect(result).toBeNull()
    })

    it('status を published に変更すると publishedAt を自動設定する', async () => {
      const repo = createMockPostRepository()
      const params: UpdatePostParams = {
        status: 'published',
        updatedAt: new Date(),
      }
      const updatedPost: Post = { ...mockPost, status: 'published', publishedAt: new Date() }
      ;(repo.update as ReturnType<typeof vi.fn>).mockResolvedValue(updatedPost)
      vi.spyOn(hooks, 'applyFilters').mockReturnValue({ ...params })
      vi.spyOn(hooks, 'doAction')
      const useCases = new PostUseCases(repo)

      await useCases.updatePost('post-1', params)

      const updateCall = (repo.update as ReturnType<typeof vi.fn>).mock.calls[0][1]
      expect(updateCall.publishedAt).toBeInstanceOf(Date)
    })
  })

  describe('deletePost', () => {
    it('記事を削除し post:before_delete と post:after_delete アクションを実行する', async () => {
      const repo = createMockPostRepository()
      ;(repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockPost)
      ;(repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(mockPost)
      const actionSpy = vi.spyOn(hooks, 'doAction')
      const useCases = new PostUseCases(repo)

      await useCases.deletePost('post-1')

      expect(repo.findById).toHaveBeenCalledWith('post-1')
      expect(actionSpy).toHaveBeenCalledWith('post:before_delete', 'post-1')
      expect(repo.delete).toHaveBeenCalledWith('post-1')
      expect(actionSpy).toHaveBeenCalledWith('post:after_delete', mockPost)
    })

    it('存在しない記事の削除はエラーをスローする', async () => {
      const repo = createMockPostRepository()
      ;(repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null)
      const useCases = new PostUseCases(repo)

      await expect(useCases.deletePost('nonexistent')).rejects.toThrow('Post not found')
    })
  })
})
