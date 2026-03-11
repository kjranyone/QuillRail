import { UserRepository } from '@/domain/repositories/user-repository';
import { User, AuthorProfile, SocialLinks } from '@/domain/models/user';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

function toUser(row: typeof users.$inferSelect): User {
  let socialLinks: SocialLinks | null = null;
  if (row.socialLinks) {
    try {
      socialLinks = JSON.parse(row.socialLinks) as SocialLinks;
    } catch {
      socialLinks = null;
    }
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    image: row.image,
    role: row.role as User['role'],
    displayName: row.displayName,
    bio: row.bio,
    websiteUrl: row.websiteUrl,
    socialLinks,
  };
}

export class DrizzleUserRepository implements UserRepository {
  async findById(id: string): Promise<User | null> {
    const result = await db.query.users.findFirst({
      where: eq(users.id, id),
    });
    if (!result) return null;
    return toUser(result);
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (!result) return null;
    return toUser(result);
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await db.update(users)
      .set({ password: passwordHash })
      .where(eq(users.id, id));
  }

  async updateAuthorProfile(id: string, profile: Partial<AuthorProfile>): Promise<User | null> {
    const updateData: Record<string, unknown> = {};

    if (profile.displayName !== undefined) updateData.displayName = profile.displayName;
    if (profile.bio !== undefined) updateData.bio = profile.bio;
    if (profile.websiteUrl !== undefined) updateData.websiteUrl = profile.websiteUrl;
    if (profile.image !== undefined) updateData.image = profile.image;
    if (profile.socialLinks !== undefined) {
      updateData.socialLinks = profile.socialLinks ? JSON.stringify(profile.socialLinks) : null;
    }

    await db.update(users).set(updateData).where(eq(users.id, id));

    return this.findById(id);
  }
}
