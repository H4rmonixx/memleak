import type { ReactNode } from "react";
import Link from "next/link";
import { BackToDashboardLink } from "@/components/study/BackToDashboardLink";
import type { SessionClosedReason } from "@/components/study/types";
import { buttonStyles } from "@/components/ui/Button";

const CLOSED_MESSAGES: Record<
  SessionClosedReason,
  { title: string; text: string }
> = {
  unavailable: {
    title: "This study set is no longer available",
    text: "It was deleted or is no longer shared with you.",
  },
  canceled: {
    title: "This session was canceled",
    text: "You can start a new one from the dashboard.",
  },
};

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

export function SessionClosedMessage({
  reason,
}: {
  reason: SessionClosedReason;
}) {
  const { title, text } = CLOSED_MESSAGES[reason];
  return (
    <StudyMessage title={title} actions={<BackToDashboardLink />}>
      <p>{text}</p>
    </StudyMessage>
  );
}

/** In a multiple choice with a single answer. */
export function NotEnoughChoicesMessage({
  text,
  flashcardsPath,
}: {
  text: string;
  /** The same session with flashcards. */
  flashcardsPath: string;
}) {
  return (
    <StudyMessage
      title="Not enough answers to choose from"
      actions={
        <Link href={flashcardsPath} className={buttonStyles()}>
          Continue with flashcards
        </Link>
      }
    >
      <p>
        “{text}” has no wrong answers. They come from the item’s own list and
        from the other items in the set.
      </p>
    </StudyMessage>
  );
}
