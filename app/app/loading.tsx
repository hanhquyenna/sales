// App loading state (AUD-241): every /app page renders behind ONE
// skeleton while its data loads, so a navigation click gives instant
// visual feedback instead of the old page sitting frozen for the ~0.6s
// live RSC round-trip. Mirrors app/admin/loading.tsx (AUD-259) exactly
// so the skeleton is identical on both surfaces.
export default function AppLoading() {
  return (
    <div aria-busy="true" className="animate-pulse">
      <div className="h-8 w-56 rounded-lg bg-cream-dark" />
      <div className="mt-2 h-4 w-96 max-w-full rounded bg-cream-dark" />
      <div className="mt-6 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-cream-dark" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded bg-cream-dark" />
                <div className="h-3 w-64 max-w-full rounded bg-cream-dark" />
              </div>
            </div>
            <div className="mt-4 h-3.5 w-full rounded-full bg-cream-dark" />
            <div className="mt-2 h-3 w-72 max-w-full rounded bg-cream-dark" />
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-ink-soft">Loading…</p>
    </div>
  );
}
