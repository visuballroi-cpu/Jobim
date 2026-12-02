// Shown instantly on every navigation inside the app while the page's data loads.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-md bg-line" />
        <div className="h-4 w-96 max-w-full rounded bg-line/70" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 rounded-xl border border-line bg-paper" />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-4 rounded-xl border border-line bg-paper p-5">
          <div className="h-12 w-12 shrink-0 rounded-lg bg-line" />
          <div className="flex-1 space-y-2.5">
            <div className="h-5 w-1/2 rounded bg-line" />
            <div className="h-4 w-1/3 rounded bg-line/70" />
            <div className="flex gap-2 pt-1">
              <div className="h-5 w-16 rounded bg-line/70" />
              <div className="h-5 w-20 rounded bg-line/70" />
              <div className="h-5 w-14 rounded bg-line/70" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
