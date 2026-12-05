export default function DashboardLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat halaman dashboard"
      className="space-y-6"
    >
      <div className="space-y-2">
        <div className="h-3 w-32 animate-pulse rounded bg-ink/15" />
        <div className="h-8 w-64 animate-pulse rounded-lg bg-ink/15" />
        <div className="h-4 w-full max-w-md animate-pulse rounded bg-ink/10" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-2xl border-2 border-ink/20 bg-white/80 p-5"
          />
        ))}
      </div>

      <div className="h-72 animate-pulse rounded-2xl border-2 border-ink/20 bg-white/80 p-6" />
    </div>
  );
}
