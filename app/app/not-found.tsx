import Link from "next/link";

export default function AppNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <p className="text-[15px] font-semibold text-ink">This page could not be found</p>
      <p className="mt-1.5 max-w-[420px] text-[13px] leading-relaxed text-ink-soft">
        The table or page you are looking for does not exist in this workspace, or it has been deleted.
      </p>
      <Link
        href="/app"
        className="mt-5 rounded-md bg-accent px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-accent-dark"
      >
        Back to Home
      </Link>
    </div>
  );
}
