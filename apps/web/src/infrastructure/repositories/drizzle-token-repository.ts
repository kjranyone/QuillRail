import {
  TokenRepository,
  VerificationToken,
} from "@/domain/repositories/token-repository";
import { db } from "@/db";
import { verificationTokens } from "@/db/schema";
import { and, eq, lt } from "drizzle-orm";

export class DrizzleTokenRepository implements TokenRepository {
  async create(token: VerificationToken): Promise<VerificationToken> {
    await db.insert(verificationTokens).values({
      identifier: token.identifier,
      token: token.token,
      expires: token.expires,
    });
    return token;
  }

  async find(
    identifier: string,
    token: string,
  ): Promise<VerificationToken | null> {
    const result = await db.query.verificationTokens.findFirst({
      where: and(
        eq(verificationTokens.identifier, identifier),
        eq(verificationTokens.token, token),
      ),
    });
    return result || null;
  }

  async delete(identifier: string, token: string): Promise<void> {
    await db
      .delete(verificationTokens)
      .where(
        and(
          eq(verificationTokens.identifier, identifier),
          eq(verificationTokens.token, token),
        ),
      );
  }

  async deleteExpired(): Promise<number> {
    const result = await db
      .delete(verificationTokens)
      .where(lt(verificationTokens.expires, new Date()))
      .returning();
    return result.length;
  }
}
