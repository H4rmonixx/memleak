"use client";

import type { ReactNode } from "react";
import { CardContent } from "@/components/study/CardContent";
import type { StudyCard } from "@/components/study/types";
import { otherSide, SIDE_LABELS, type Side } from "@/lib/study/games";

/** The content of a flashcard; a click anywhere on it turns it over. */
export function Flashcard({
  card,
  question,
  showAnswer,
  onToggle,
  detail,
}: {
  card: StudyCard;
  /** The side shown first. */
  question: Side;
  showAnswer: boolean;
  onToggle: () => void;
  /** Shown in the top right corner. */
  detail?: ReactNode;
}) {
  const answer = otherSide(question);
  const side = showAnswer ? answer : question;

  return (
    <div className="relative flex min-h-[min(42vh,24rem)] flex-col rounded-t-2xl p-4 sm:p-8">
      {/* Covers the card; the photo stays clickable above it. */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={`${showAnswer ? "Hide" : "Show"} ${SIDE_LABELS[answer].toLowerCase()}`}
        className="absolute inset-0 cursor-pointer rounded-t-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-violet-700"
      />
      <div className="pointer-events-none relative flex min-h-5 items-center justify-between gap-4">
        <span className="text-sm font-medium text-slate-500">
          {SIDE_LABELS[side]}
        </span>
        {detail}
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none relative flex flex-1 items-center justify-center py-6"
      >
        <CardContent
          key={side}
          text={card[side]}
          image={card.images.find((image) => image.side === side) ?? null}
          above={
            showAnswer && (
              <p className="mb-3 whitespace-pre-line wrap-anywhere text-slate-500">
                {card[question]}
              </p>
            )
          }
          below={
            showAnswer &&
            card.explanation && (
              <p className="text-sm leading-6 whitespace-pre-line wrap-anywhere text-slate-600">
                {card.explanation}
              </p>
            )
          }
        />
      </div>
    </div>
  );
}
