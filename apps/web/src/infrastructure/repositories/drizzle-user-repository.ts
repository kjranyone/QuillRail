import { UserRepository } from "@/domain/repositories/user-repository";
import { User, AuthorProfile, SocialLinks } from "@/domain/models/user";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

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
    role: row.role as User["role"],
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

  async findAll(): Promise<User[]> {
    const results = await db
      .select()
      .from(users)
      .orderBy(sql`${users.id} ASC`);
    return results.map(toUser);
  }

  async delete(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async updateRole(id: string, role: User["role"]): Promise<User | null> {
    const [result] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, id))
      .returning();
    if (!result) return null;
    return toUser(result);
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await db
      .update(users)
      .set({ password: passwordHash })
      .where(eq(users.id, id));
  }

  async updatePasswordAndInvalidateSessions(
    id: string,
    passwordHash: string,
  ): Promise<void> {
    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ password: passwordHash, passwordChangedAt: new Date() })
        .where(eq(users.id, id));
      await tx.delete(sessions).where(eq(sessions.userId, id));
    });
  }

  async deleteSessionsByUserId(userId: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }

  async getPasswordChangedAt(id: string): Promise<Date | null> {
    const result = await db
      .select({ passwordChangedAt: users.passwordChangedAt })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return result[0]?.passwordChangedAt ?? null;
  }

  async updateAuthorProfile(
    id: string,
    profile: Partial<AuthorProfile>,
  ): Promise<User | null> {
    const updateData: Record<string, unknown> = {};

    if (profile.displayName !== undefined)
      updateData.displayName = profile.displayName;
    if (profile.bio !== undefined) updateData.bio = profile.bio;
    if (profile.websiteUrl !== undefined)
      updateData.websiteUrl = profile.websiteUrl;
    if (profile.image !== undefined) updateData.image = profile.image;
    if (profile.socialLinks !== undefined) {
      updateData.socialLinks = profile.socialLinks
        ? JSON.stringify(profile.socialLinks)
        : null;
    }

    await db.update(users).set(updateData).where(eq(users.id, id));

    return this.findById(id);
  }
}
