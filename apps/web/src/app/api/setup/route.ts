import { db } from "@/db";
import { users } from "@/db/schema";
import { count } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const [result] = await db.select({ count: count() }).from(users);

    if (result.count > 0) {
      return NextResponse.json(
        { error: "Setup already completed" },
        { status: 400 },
      );
    }

    const body = (await request.json()) as {
      name: string;
      email: string;
      password: string;
      siteName?: string;
      setupSecret?: string;
    };
    const { name, email, password, setupSecret } = body;
    
    // Simple hash for Edge environment (In production, use a more robust library if available)
    const hashPassword = async (pwd: string) => {
      const encoder = new TextEncoder();
      const data = encoder.encode(pwd + (process.env.AUTH_SECRET || 'fallback-salt'));
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    // Check SETUP_SECRET if defined in environment
    const requiredSecret = process.env.SETUP_SECRET;
    if (requiredSecret && setupSecret !== requiredSecret) {
      return NextResponse.json(
        { error: "Invalid setup secret" },
        { status: 403 },
      );
    }

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 },
      );
    }

    try {
      await db.transaction(async (tx) => {
        const [existing] = await tx.select({ count: count() }).from(users);
        if (existing.count > 0) {
          throw new Error("Setup already completed");
        }

        await tx.insert(users).values({
          name,
          email,
          password: await hashPassword(password),
          role: "admin",
        });
      });
    } catch (e: any) {
      if (e.message === "Setup already completed") {
        return NextResponse.json({ error: e.message }, { status: 400 });
      }
      throw e;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Setup error:", error);
    return NextResponse.json({ error: "Setup failed", details: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const [result] = await db.select({ count: count() }).from(users);
    return NextResponse.json({ needsSetup: result.count === 0 });
  } catch (error) {
    console.error("Setup check error:", error);
    return NextResponse.json({ needsSetup: true });
  }
}
