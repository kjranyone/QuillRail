import NextAuth from "next-auth";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hooks } from "@/lib/plugins";
import { verifyPassword, hashPassword, isLegacyHash } from "@/lib/hash";
import { DrizzleUserRepository } from "@/infrastructure/repositories/drizzle-user-repository";
import type { Provider } from "next-auth/providers";

const userRepo = new DrizzleUserRepository();

// NOTE: In-memory caching is ineffective on Cloudflare Workers because each
// request runs in an isolated isolate. The cache is always empty on startup.
// We query the DB directly on every jwt callback invocation instead.
// If performance becomes a concern, consider using KV or Durable Objects.

const authProvider = process.env.AUTH_PROVIDER || "admin-password";

if (authProvider === "admin-password" && !process.env.AUTH_SECRET) {
  throw new Error(
    "FATAL: AUTH_SECRET environment variable is required when using admin-password provider. " +
    "Set a strong random string (32+ characters) in your environment.",
  );
}

const providers: Provider[] = [];

if (authProvider === "github" && process.env.GITHUB_CLIENT_ID) {
  providers.push(GitHub);
}

if (authProvider === "admin-password" || authProvider === "credentials") {
  providers.push(
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, email));

        if (!user) return null;

        const storedPassword = user.password as string;
        if (!storedPassword) return null;

        if (!(await verifyPassword(password, storedPassword))) {
          return null;
        }

        if (isLegacyHash(storedPassword)) {
          const newHash = await hashPassword(password);
          await db
            .update(users)
            .set({ password: newHash })
            .where(eq(users.id, user.id));
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role as "admin" | "editor" | "viewer",
        };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db),
  providers,
  session: {
    strategy: authProvider === "github" ? "database" : "jwt",
  },
  pages: {
    signIn: "/login",
  },
  events: {
    async signIn({ user }) {
      hooks.doAction("user:login", user);
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      // Initial sign-in: populate token from user object
      if (user) {
        const changedAt = await userRepo.getPasswordChangedAt(user.id!);
        token.id = user.id;
        token.role = user.role;
        token.passwordChangedAt = changedAt?.toISOString() ?? null;
        return token;
      }

      // Subsequent token refreshes: check if password was changed
      if (token.id) {
        const changedAt = await userRepo.getPasswordChangedAt(token.id as string);
        const tokenChangedAt = token.passwordChangedAt as string | null;
        if (
          changedAt &&
          (!tokenChangedAt || new Date(changedAt) > new Date(tokenChangedAt))
        ) {
          // Password was changed after this token was issued — invalidate session
          // Return an empty object to signal NextAuth to clear the session
          return {} as typeof token;
        }
      }

      return token;
    },
    async session({ session, token, user }) {
      if (session.user) {
        if (authProvider === "github") {
          session.user.id = user.id;
          session.user.role = (user.role ?? "viewer") as "admin" | "editor" | "viewer";
        } else {
          // If token.id is undefined, the session was invalidated (password change).
          // Return a session with empty id so downstream auth checks treat user as unauthenticated.
          if (!token.id) {
            session.user.id = "";
            session.user.role = "viewer";
            return session;
          }
          session.user.id = token.id as string;
          session.user.role = (token.role ?? "viewer") as "admin" | "editor" | "viewer";
        }
      }
      return session;
    },
  },
});
