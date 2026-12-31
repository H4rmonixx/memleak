"use client";

import { useState, type ReactNode } from "react";
import { FlashcardThumbnail } from "@/components/dashboard/FlashcardThumbnail";
import type { StudyCard } from "@/components/study/types";

/** The content of a flashcard; a click anywhere on it turns it over. */
export function Flashcard({
  card,
  showAnswer,
  onToggle,
  detail,
}: {
  card: StudyCard;
  showAnswer: boolean;
  onToggle: () => void;
  /** Shown in the top right corner. */
  detail?: ReactNode;
}) {
  const side = showAnswer ? "back" : "front";
  const [missingImageId, setMissingImageId] = useState<number | null>(null);
  // A photo deleted during the session leaves only the text.
  const image = card.images.find(
    (image) => image.side === side && image.id !== missingImageId,
  );

  return (
    <div className="relative flex min-h-[min(42vh,24rem)] flex-col rounded-t-2xl p-4 sm:p-8">
      {/* Covers the card; the photo stays clickable above it. */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={showAnswer ? "Hide answer" : "Show answer"}
        className="absolute inset-0 cursor-pointer rounded-t-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-violet-700"
      />
      <div className="pointer-events-none relative flex min-h-5 items-center justify-between gap-4">
        <span className="text-sm font-medium text-slate-500">
          {showAnswer ? "Answer" : "Prompt"}
        </span>
        {detail}
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none relative flex flex-1 items-center justify-center py-6"
      >
        <div
          key={side}
          className={`w-full transition duration-200 motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 ${
            image
              ? "grid items-center gap-6 sm:grid-cols-2 sm:gap-10"
              : "max-w-3xl text-center"
          }`}
        >
          <div className="min-w-0">
            {showAnswer && (
              <p className="mb-3 whitespace-pre-line wrap-anywhere text-slate-500">
                {card.front}
              </p>
            )}
            <p className="text-3xl leading-tight font-bold tracking-tight whitespace-pre-line wrap-anywhere text-slate-950 sm:text-5xl">
              {card[side]}
            </p>
            {showAnswer && card.explanation && (
              <p
                className={`mt-5 max-w-xl text-sm leading-6 whitespace-pre-line wrap-anywhere text-slate-600 ${
                  image ? "" : "mx-auto"
                }`}
              >
                {card.explanation}
              </p>
            )}
          </div>
          {image && (
            <div className="flex sm:justify-end">
              <span className="pointer-events-auto inline-flex max-w-full">
                <FlashcardThumbnail
                  key={image.id}
                  image={image}
                  text={card[side]}
                  size="large"
                  onError={() => setMissingImageId(image.id)}
                />
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
