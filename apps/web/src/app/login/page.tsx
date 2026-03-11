import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { count } from "drizzle-orm";
import LoginForm from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const [userCount] = await db.select({ count: count() }).from(users);

  if (userCount.count === 0) {
    redirect("/setup");
  }

  return <LoginForm />;
}
