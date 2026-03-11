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
    };
    const { name, email, password } = body;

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

    await db.insert(users).values({
      name,
      email,
      role: "admin",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Setup error:", error);
    return NextResponse.json({ error: "Setup failed" }, { status: 500 });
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
