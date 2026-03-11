import { describe, it, expect, vi } from 'vitest'
import { AuthorUseCases } from './author-usecases'
import { UserRepository } from '@/domain/repositories/user-repository'
import { User, AuthorProfile } from '@/domain/models/user'

function createMockUserRepository(): UserRepository {
  return {
    findById: vi.fn(),
    updateAuthorProfile: vi.fn(),
  }
}

const mockUser: User = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
  image: null,
  role: 'admin',
  displayName: null,
  bio: null,
  websiteUrl: null,
  socialLinks: null,
}

describe('AuthorUseCases', () => {
  describe('getAuthorProfile', () => {
    it('ユーザーIDでプロフィールを取得できる', async () => {
      const repo = createMockUserRepository()
      ;(repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockUser)
      const useCases = new AuthorUseCases(repo)

      const result = await useCases.getAuthorProfile('user-1')

      expect(repo.findById).toHaveBeenCalledWith('user-1')
      expect(result).toEqual(mockUser)
    })

    it('存在しないユーザーの場合nullを返す', async () => {
      const repo = createMockUserRepository()
      ;(repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null)
      const useCases = new AuthorUseCases(repo)

      const result = await useCases.getAuthorProfile('nonexistent')

      expect(result).toBeNull()
    })
  })

  describe('updateAuthorProfile', () => {
    it('プロフィールを更新できる', async () => {
      const repo = createMockUserRepository()
      const updatedUser: User = {
        ...mockUser,
        displayName: 'New Display Name',
        bio: 'Hello world',
        websiteUrl: 'https://example.com',
        socialLinks: { twitter: 'https://x.com/test', github: 'https://github.com/test' },
      }
      ;(repo.updateAuthorProfile as ReturnType<typeof vi.fn>).mockResolvedValue(updatedUser)
      const useCases = new AuthorUseCases(repo)

      const profile: Partial<AuthorProfile> = {
        displayName: 'New Display Name',
        bio: 'Hello world',
        websiteUrl: 'https://example.com',
        socialLinks: { twitter: 'https://x.com/test', github: 'https://github.com/test' },
      }

      const result = await useCases.updateAuthorProfile('user-1', profile)

      expect(repo.updateAuthorProfile).toHaveBeenCalledWith('user-1', profile)
      expect(result).toEqual(updatedUser)
      expect(result?.displayName).toBe('New Display Name')
      expect(result?.bio).toBe('Hello world')
    })

    it('部分的な更新ができる', async () => {
      const repo = createMockUserRepository()
      const partiallyUpdated: User = { ...mockUser, bio: 'Just a bio' }
      ;(repo.updateAuthorProfile as ReturnType<typeof vi.fn>).mockResolvedValue(partiallyUpdated)
      const useCases = new AuthorUseCases(repo)

      const result = await useCases.updateAuthorProfile('user-1', { bio: 'Just a bio' })

      expect(repo.updateAuthorProfile).toHaveBeenCalledWith('user-1', { bio: 'Just a bio' })
      expect(result?.bio).toBe('Just a bio')
    })

    it('存在しないユーザーの更新はnullを返す', async () => {
      const repo = createMockUserRepository()
      ;(repo.updateAuthorProfile as ReturnType<typeof vi.fn>).mockResolvedValue(null)
      const useCases = new AuthorUseCases(repo)

      const result = await useCases.updateAuthorProfile('nonexistent', { bio: 'test' })

      expect(result).toBeNull()
    })
  })
})
