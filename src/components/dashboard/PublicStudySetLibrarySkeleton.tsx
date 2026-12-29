import { Skeleton } from "@/components/ui/Skeleton";

/** Mirrors StudySetCard in its list layout. */
export function PublicStudySetLibrarySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading study sets"
      aria-busy="true"
      className="grid gap-3"
    >
      {[0, 1, 2, 3].map((card) => (
        <div
          key={card}
          className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:gap-6"
        >
          <div className="min-w-0 flex-1">
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="mt-1 h-4 w-32" />
            <Skeleton className="mt-2 h-10 w-4/5" />
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:min-w-48 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-8 w-20 bg-violet-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
