import { Skeleton } from "@/components/ui/Skeleton";

export function StudySetEditorSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading study set"
      aria-busy="true"
      className="space-y-10"
    >
      <div className="grid gap-x-10 gap-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[2fr_3fr] sm:p-6">
        <FieldSkeleton />
        <FieldSkeleton />
      </div>

      <div>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <Skeleton className="h-8 w-28" />
            <Skeleton className="mt-1 h-5 w-48" />
          </div>
          <Skeleton className="h-10 w-28 bg-violet-200" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:gap-6 sm:px-6"
            >
              <Skeleton className="h-10 w-8.5 shrink-0 bg-violet-200" />
              <div className="grid flex-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-5 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FieldSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-16" />
      <div className="border-b border-slate-200 py-2">
        <Skeleton className="h-6 w-3/4" />
      </div>
    </div>
  );
}
