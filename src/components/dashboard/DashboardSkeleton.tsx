function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-slate-200 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      aria-busy="true"
      className="space-y-10"
    >
      <div className="relative flex min-h-64 items-center overflow-hidden rounded-xl border border-violet-200 bg-white px-6 pt-8 pb-14 sm:px-9 sm:pt-10 sm:pb-14">
        <div className="relative z-10 w-full max-w-xl space-y-3">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-10 w-72 max-w-full" />
          <Skeleton className="h-5 w-[28rem] max-w-full" />
          <Skeleton className="mt-5 h-10 w-52 bg-violet-200" />
        </div>
        <Skeleton className="absolute -right-4 bottom-0 hidden h-52 w-[42%] rounded-t-[45%] bg-violet-200/70 sm:block" />
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-2">
          <Skeleton className="size-2 rounded-full bg-violet-700" />
          <Skeleton className="size-2 rounded-full" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-16" />
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-violet-100 bg-white/95 p-4 sm:p-6">
        <div className="flex gap-2 border-b border-slate-200 pb-3">
          {[0, 1, 2].map((tab) => (
            <Skeleton key={tab} className="h-10 w-32 rounded-xl" />
          ))}
        </div>
        <div className="space-y-4 pt-6">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-10 w-full max-w-md" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((card) => (
              <div
                key={card}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="mt-4 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-4/5" />
                <Skeleton className="mt-7 h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
