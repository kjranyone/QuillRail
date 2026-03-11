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

// Hash for Edge environment
const verifyPassword = async (pwd: string, storedHash: string) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(pwd + (process.env.AUTH_SECRET || 'fallback-salt'));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const currentHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return currentHash === storedHash;
};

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

        if (authProvider === "admin-password") {
          const adminEmail = process.env.ADMIN_EMAIL || "admin@localhost";
          const adminPassword = process.env.ADMIN_PASSWORD || "admin";

          if (email === adminEmail && password === adminPassword) {
            return {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role as "admin" | "editor" | "viewer",
            };
          }
          return null;
        }

        const storedPassword = user.password as string;
        if (!await verifyPassword(password, storedPassword)) {
          return null;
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
        } else {
          session.user.id = token.id as string;
          session.user.role = token.role as "admin" | "editor" | "viewer";
        }
      }
      return session;
    },
  },
});
