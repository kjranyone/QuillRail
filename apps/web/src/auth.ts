import NextAuth from "next-auth";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import { db } from "@/db";
import { users } from "@/db/schema";
import { count, eq } from "drizzle-orm";
import { hooks } from "@/lib/plugins";

const authProvider = process.env.AUTH_PROVIDER || "admin-password";

const providers: any[] = [];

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

        if (authProvider === "admin-password") {
          const adminEmail = process.env.ADMIN_EMAIL || "admin@localhost";
          const adminPassword = process.env.ADMIN_PASSWORD || "admin";

          if (email === adminEmail && password === adminPassword) {
            let [user] = await db
              .select()
              .from(users)
              .where(eq(users.email, email));

            if (!user) {
              [user] = await db
                .insert(users)
                .values({
                  email,
                  name: "Admin",
                  role: "admin",
                })
                .returning();
            }

            return {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role as "admin" | "editor" | "viewer",
            };
          }
          return null;
        }

        if (authProvider === "credentials") {
          const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, email));

          if (!user) return null;

          // For credentials provider, password verification would go here
          // For now, we'll use a simple comparison (should use bcrypt in production)
          const storedPassword = (user as any).password;
          if (storedPassword !== password) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role as "admin" | "editor" | "viewer",
          };
        }

        return null;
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
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token, user }) {
      if (session.user) {
        if (authProvider === "github") {
          session.user.id = user.id;
          session.user.role = (user as any).role;

          const [result] = await db.select({ count: count() }).from(users);
          if (result.count === 1 && (user as any).role === "viewer") {
            await db
              .update(users)
              .set({ role: "admin" })
              .where(eq(users.id, user.id));
            session.user.role = "admin";
          }
        } else {
          session.user.id = token.id as string;
          session.user.role = token.role as "admin" | "editor" | "viewer";
        }
      }
      return session;
    },
  },
});
