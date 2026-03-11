export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main
        className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start"
        role="main"
      >
        <section className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <header>
            <h1 className="max-w-md text-5xl font-bold leading-tight tracking-tight text-black dark:text-zinc-50">
              QuillRail
            </h1>
          </header>
          <p className="max-w-md text-xl leading-8 text-zinc-600 dark:text-zinc-400">
            Modern blog editor and publishing platform built for the Edge.
          </p>
        </section>
        <nav
          className="flex flex-col gap-4 text-base font-medium sm:flex-row"
          aria-label="Main Navigation"
        >
          <a
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-black text-white px-8 transition-colors hover:bg-[#383838] dark:bg-white dark:text-black dark:hover:bg-[#ccc]"
            href="/admin/posts"
          >
            Get Started
          </a>
        </nav>
      </main>
    </div>
  );
}
