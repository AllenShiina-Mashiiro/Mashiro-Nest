function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-ink-200/70 dark:bg-white/10 ${className}`}
    />
  );
}

const PANEL =
  "rounded-2xl border border-ink-100 bg-white/80 p-4 dark:border-white/8 dark:bg-white/[0.04]";

export default function AdminLoading() {
  return (
    <div role="status" aria-label="正在加载页面" aria-busy="true" className="space-y-5">
      <span className="sr-only">正在加载页面…</span>

      <div className="space-y-2">
        <SkeletonBlock className="h-6 w-40" />
        <SkeletonBlock className="h-3 w-64 max-w-full" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={PANEL}>
            <SkeletonBlock className="h-3 w-16" />
            <SkeletonBlock className="mt-3 h-7 w-12" />
          </div>
        ))}
      </div>

      <div className={`space-y-4 ${PANEL}`}>
        <SkeletonBlock className="h-4 w-28" />
        {[0, 1, 2, 3, 4].map((index) => (
          <SkeletonBlock key={index} className="h-3.5 w-full" />
        ))}
      </div>
    </div>
  );
}
