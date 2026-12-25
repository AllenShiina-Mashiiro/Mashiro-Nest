function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-ink-200/70 dark:bg-white/10 ${className}`} />;
}

function PostCardSkeleton() {
  return (
    <article className="card flex gap-4 overflow-hidden p-4 sm:gap-5 sm:p-5">
      <SkeletonBlock className="hidden h-28 w-36 shrink-0 rounded-xl sm:block" />
      <div className="min-w-0 flex-1 space-y-3 py-1">
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-3 w-16" />
          <SkeletonBlock className="h-3 w-20" />
        </div>
        <SkeletonBlock className="h-5 w-3/4 max-w-md" />
        <SkeletonBlock className="h-3 w-full max-w-xl" />
        <SkeletonBlock className="h-3 w-2/3 max-w-lg" />
        <div className="flex gap-2 pt-1">
          <SkeletonBlock className="h-5 w-12 rounded-full" />
          <SkeletonBlock className="h-5 w-14 rounded-full" />
        </div>
      </div>
    </article>
  );
}

export default function SiteLoading() {
  return (
    <div
      role="status"
      aria-label="正在加载页面"
      aria-busy="true"
      className="min-h-[70vh] pb-16"
    >
      <span className="sr-only">正在加载页面…</span>

      <div className="mx-auto max-w-[1180px] px-4 pt-20 sm:pt-24">
        <SkeletonBlock className="h-48 w-full rounded-[1.75rem] sm:h-64 lg:h-72" />

        <div className="mt-5 flex flex-col gap-5 lg:flex-row">
          <aside className="hidden w-64 shrink-0 space-y-4 lg:block">
            <div className="card space-y-4 p-5">
              <div className="flex items-center gap-3">
                <SkeletonBlock className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <SkeletonBlock className="h-4 w-28" />
                  <SkeletonBlock className="h-3 w-20" />
                </div>
              </div>
              <SkeletonBlock className="h-3 w-full" />
              <SkeletonBlock className="h-3 w-5/6" />
              <div className="hairline" />
              <SkeletonBlock className="h-4 w-24" />
              <div className="flex flex-wrap gap-2">
                <SkeletonBlock className="h-6 w-14 rounded-full" />
                <SkeletonBlock className="h-6 w-16 rounded-full" />
                <SkeletonBlock className="h-6 w-12 rounded-full" />
                <SkeletonBlock className="h-6 w-20 rounded-full" />
              </div>
            </div>
          </aside>

          <section className="min-w-0 flex-1 space-y-4">
            <div className="flex items-center justify-between px-1">
              <SkeletonBlock className="h-5 w-28" />
              <SkeletonBlock className="h-4 w-16" />
            </div>
            <PostCardSkeleton />
            <PostCardSkeleton />
            <PostCardSkeleton />
          </section>
        </div>
      </div>
    </div>
  );
}
