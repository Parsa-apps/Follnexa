export default function AppLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 animate-pulse rounded-xl bg-ink-950/[0.06] dark:bg-white/10" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded-lg bg-ink-950/[0.04] dark:bg-white/[0.06]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-3xl bg-white/60 dark:bg-white/[0.04]" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-3xl bg-white/60 dark:bg-white/[0.04]" />
    </div>
  );
}
