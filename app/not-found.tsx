import Link from "next/link";

// Plain 404: no old product menus (the self-serve pages now redirect).
export default function NotFound() {
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-[1328px] items-center px-5 py-5">
        <Link href="/" className="flex items-center gap-2 text-[18px] font-semibold">
          <img src="/brand/beeblast-logo.svg" alt="BeeBlast" width={109} height={28} className="h-7 w-auto" />
        </Link>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-[13px] font-bold uppercase tracking-wider text-ink-soft">404</div>
        <h1 className="mt-3 text-[40px] font-semibold leading-[1.05] tracking-tight md:text-5xl">This page could not be found.</h1>
        <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-ink-soft">
          The page you are looking for does not exist or has moved. Head back home and start again from there.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white">Back to home</Link>
          <Link href="/pricing" className="rounded-full bg-white px-6 py-3 text-[15px] font-semibold ring-1 ring-line">See pricing</Link>
        </div>
      </main>
    </div>
  );
}
