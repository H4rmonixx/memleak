import type { MouseEvent, ReactNode } from "react";
import { Alert } from "@/components/ui/Alert";

/** How much of a round is done. */
export function RoundProgress({
  label,
  value,
  total,
}: {
  label: string;
  value: number;
  total: number;
}) {
  return (
    <div className="mb-4 flex items-center gap-4 text-sm font-semibold">
      <h2 className="shrink-0 text-slate-900">{label}</h2>
      <div
        role="progressbar"
        aria-label="Flashcard progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
        className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-violet-600 transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${(value / total) * 100}%` }}
        />
      </div>
      <span aria-live="polite" className="shrink-0 text-slate-600 tabular-nums">
        {value} / {total}
      </span>
    </div>
  );
}

/** The current flashcard on its pile: progress above it, actions below. */
export function StudyPanel({
  header,
  cardsBelow,
  actions,
  error,
  stickyActions = true,
  children,
}: {
  header: ReactNode;
  /** How many flashcards wait under the current one. */
  cardsBelow: number;
  actions: ReactNode;
  error?: string | null;
  /** Keeps the actions in view under a tall card, covering its end. */
  stickyActions?: boolean;
  children: ReactNode;
}) {
  return (
    <section>
      {header}

      {/* The space below is for the edges of the next cards. */}
      <div className="relative isolate pb-4">
        {cardsBelow > 1 && (
          <div className="absolute inset-x-6 bottom-0 -z-20 h-16 rounded-2xl border border-slate-200 bg-white shadow-sm" />
        )}
        {cardsBelow > 0 && (
          <div className="absolute inset-x-3 bottom-2 -z-10 h-16 rounded-2xl border border-slate-200 bg-white shadow-sm" />
        )}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-md shadow-slate-900/5">
          {children}
          <div
            className={`rounded-b-2xl bg-white px-4 pt-3 pb-5 sm:px-8 sm:pb-8 ${
              stickyActions ? "sticky bottom-0 z-10" : ""
            }`}
          >
            {error && (
              <Alert variant="error" className="mb-4">
                {error}
              </Alert>
            )}
            <div className="flex justify-center gap-3">{actions}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * An action button often takes the place of another one, so the second click
 * of a double click must not press the new one.
 */
export function isSecondClick(event: MouseEvent) {
  return event.detail > 1;
}

/** Actions of the same size: half of the card each on a phone. */
export const STUDY_ACTION_STYLES = "min-h-12 flex-1 sm:max-w-56";
