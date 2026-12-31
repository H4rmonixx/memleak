import { Skeleton } from "@/components/ui/Skeleton";

/** Mirrors StudySetGrid with StudySetCard. */
export function StudySetGridSkeleton({
  layout = "grid",
}: {
  layout?: "grid" | "list";
}) {
  const isList = layout === "list";

  return (
    <div
      role="status"
      aria-label="Loading study sets"
      aria-busy="true"
      className={
        isList ? "grid gap-3" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      }
    >
      {[0, 1, 2].map((card) => (
        <div
          key={card}
          className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${
            isList
              ? "flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6"
              : ""
          }`}
        >
          <div className="min-w-0 flex-1">
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="mt-1 h-4 w-32" />
            <Skeleton className="mt-2 h-10 w-4/5" />
          </div>
          <div
            className={`flex items-center justify-between gap-3 border-t border-slate-100 pt-4 ${
              isList
                ? "sm:min-w-48 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0"
                : "mt-5"
            }`}
          >
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-8 w-20 bg-violet-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
