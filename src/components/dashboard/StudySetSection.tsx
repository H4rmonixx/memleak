import type { ReactNode } from "react";

/** The title of a tab with study sets and the list below it. */
export function StudySetSection({
  id,
  title,
  description,
  headerAction,
  children,
}: {
  id: string;
  title: string;
  description: string;
  headerAction?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id={`${id}-title`}
            className="text-xl font-bold tracking-tight text-slate-950"
          >
            {title}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {headerAction}
      </div>
      {children}
    </section>
  );
}
