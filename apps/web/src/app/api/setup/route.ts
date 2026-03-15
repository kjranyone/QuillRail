import { db } from "@/db";
import { users } from "@/db/schema";
import { count } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/hash";
import { z } from "zod";

export async function POST(request: NextRequest) {
  const requiredSecret = process.env.SETUP_SECRET;
  if (!requiredSecret) {
    return NextResponse.json(
      { error: "Setup is disabled: SETUP_SECRET is not configured" },
      { status: 503 },
    );
  }

  try {
    const [result] = await db.select({ count: count() }).from(users);

    if (result.count > 0) {
      return NextResponse.json(
        { error: "Setup already completed" },
        { status: 400 },
      );
    }

    const body = z
      .object({
        name: z.string().min(1),
        email: z.string().email(),
        password: z.string().min(12, "Password must be at least 12 characters"),
        siteName: z.string().optional(),
        setupSecret: z.string(),
      })
      .parse(await request.json());
    const { name, email, password, setupSecret } = body;

    const encodedSecret = new TextEncoder().encode(requiredSecret);
    const encodedInput = new TextEncoder().encode(setupSecret);

    if (
      encodedSecret.length !== encodedInput.length ||
      !crypto.subtle.timingSafeEqual(encodedSecret, encodedInput)
    ) {
      return NextResponse.json(
        { error: "Invalid setup secret" },
        { status: 403 },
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
    } catch (e: unknown) {
      if (e instanceof Error && e.message === "Setup already completed") {
        return NextResponse.json({ error: e.message }, { status: 400 });
      }
      throw e;
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Setup error:", error);
    return NextResponse.json({ error: "Setup failed" }, { status: 500 });
  }
}
