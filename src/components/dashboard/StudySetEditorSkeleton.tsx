import { Skeleton } from "@/components/ui/Skeleton";

const SECTION_STYLES =
  "rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7";

export function StudySetEditorSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading study set"
      aria-busy="true"
      className="space-y-6"
    >
      <section className={SECTION_STYLES}>
        <Skeleton className="h-7 w-44" />
        <div className="mt-5 space-y-4">
          <FieldSkeleton />
          <FieldSkeleton controlClassName="h-20" />
          <Skeleton className="h-10 w-36 bg-violet-200" />
        </div>
      </section>

      <section className={SECTION_STYLES}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <Skeleton className="h-7 w-32" />
            <Skeleton className="mt-1 h-5 w-64 max-w-full" />
          </div>
          <Skeleton className="h-5 w-14" />
        </div>

        <div className="mb-6 rounded-lg bg-violet-50 p-4">
          <FlashcardSidesSkeleton />
          <Skeleton className="mt-3 h-9 w-36 bg-violet-200" />
        </div>

        <div className="space-y-4">
          {[0, 1, 2].map((card) => (
            <div key={card} className="rounded-lg border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-8 w-20" />
              </div>
              <FlashcardSidesSkeleton />
              <Skeleton className="mt-3 h-9 w-28" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function FlashcardSidesSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <FieldSkeleton />
      <FieldSkeleton />
    </div>
  );
}

function FieldSkeleton({
  controlClassName = "h-10",
}: {
  controlClassName?: string;
}) {
  return (
    <div>
      <Skeleton className="mb-1.5 h-5 w-20" />
      <Skeleton className={`w-full ${controlClassName}`} />
    </div>
  );
}
