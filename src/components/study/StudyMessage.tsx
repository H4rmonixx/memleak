import type { ReactNode } from "react";

/** A card shown instead of a flashcard, e.g. between rounds. */
export function StudyMessage({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <section className="flex min-h-[min(55vh,30rem)] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center shadow-md shadow-slate-900/5 sm:px-8">
      <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
        {title}
      </h2>
      <div className="mt-3 w-full max-w-xl text-slate-600">{children}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
    </section>
  );
}

export function EmptyStudySetMessage({ backLink }: { backLink: ReactNode }) {
  return (
    <StudyMessage title="Nothing to study yet" actions={backLink}>
      <p>Add some items to this study set before starting a session.</p>
    </StudyMessage>
  );
}
