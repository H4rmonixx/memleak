"use client";

import { useEffect, useRef } from "react";
import { isSecondClick } from "@/components/study/StudyPanel";
import { Button } from "@/components/ui/Button";
import { useStudyShortcuts } from "@/hooks/useStudyShortcuts";
import { RATINGS, type Rating } from "@/lib/study/fsrs/memory";

const LABELS: Record<Rating, string> = {
  again: "Again",
  hard: "Hard",
  good: "Good",
  easy: "Easy",
};

/** A key pressed twice to answer a quiz must not rate the answer too. */
const KEY_DELAY_MS = 300;

/** How well the answer was known, with the time until the next review. */
export function RatingButtons({
  intervals,
  suggested,
  pending,
  onRate,
}: {
  intervals: Record<Rating, string>;
  /** Chosen with Space or Enter. */
  suggested: Rating;
  pending: boolean;
  onRate: (rating: Rating) => void;
}) {
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  function handleKey(rating: Rating) {
    if (!pending && performance.now() - shownAt.current > KEY_DELAY_MS) {
      onRate(rating);
    }
  }

  useStudyShortcuts({
    " ": () => handleKey(suggested),
    Enter: () => handleKey(suggested),
    1: () => handleKey("again"),
    2: () => handleKey("hard"),
    3: () => handleKey("good"),
    4: () => handleKey("easy"),
  });

  return (
    <div
      role="group"
      aria-label="How well did you know it?"
      className="grid w-full max-w-2xl grid-cols-4 gap-2 sm:gap-3"
    >
      {RATINGS.map((rating) => (
        <Button
          key={rating}
          variant={
            rating === "again"
              ? suggested === "again"
                ? "danger"
                : "dangerOutline"
              : rating === suggested
                ? "primary"
                : "secondary"
          }
          disabled={pending}
          onClick={(event) => {
            if (!isSecondClick(event)) {
              onRate(rating);
            }
          }}
          className="min-h-12 flex-col gap-0! px-1! py-1.5!"
        >
          {LABELS[rating]}
          <span className="text-xs font-medium tabular-nums opacity-80">
            <span className="sr-only">, next review in </span>
            {intervals[rating]}
          </span>
        </Button>
      ))}
    </div>
  );
}
