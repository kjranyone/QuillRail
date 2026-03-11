import { isSetupNeeded } from "@/lib/setup-check";
import { redirect } from "next/navigation";

export default async function Home() {
  // サーバーサイドでのセットアップチェック
  if (await isSetupNeeded()) {
    redirect("/setup");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted font-sans">
      <main
        className="flex min-h-screen w-full max-w-[var(--theme-max-width,768px)] flex-col items-center justify-between py-32 px-16 bg-background sm:items-start"
        role="main"
      >
        <section className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <header>
            <h1 className="max-w-md text-5xl font-bold leading-tight tracking-tight text-primary">
              QuillRail
            </h1>
          </header>
          <p className="max-w-md text-xl leading-8 text-foreground opacity-80">
            Modern blog editor and publishing platform built for the Edge.
          </p>
        </section>
        <nav
          className="flex flex-col gap-4 text-base font-medium sm:flex-row"
          aria-label="Main Navigation"
        >
          <a
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-background px-8 transition-colors hover:opacity-90"
            href="/admin/posts"
          >
            Get Started
          </a>
        </nav>
      </main>
    </div>
  );
}
