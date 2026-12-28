"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import Link from "next/link";

type GameFlashcard = {
  id: number;
  front: string;
  back: string;
  position: number;
};

export function FlashcardGame({
  studySetTitle,
  sessionMode,
  flashcards,
}: {
  studySetTitle: string;
  sessionMode: "normal" | "spaced_repetition";
  flashcards: GameFlashcard[];
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  if (flashcards.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">
          No flashcards to review
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Add some cards to this study set before starting a session.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800"
        >
          Back to dashboard
        </Link>
      </section>
    );
  }

  const flashcard = flashcards[currentIndex]!;
  const progress = ((currentIndex + 1) / flashcards.length) * 100;

  function moveToCard(index: number) {
    setCurrentIndex(index);
    setShowAnswer(false);
  }

  return (
    <section className="mx-auto w-full max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {sessionMode === "spaced_repetition"
              ? "FSRS review"
              : "Normal session"}
          </p>
          <p className="mt-1 font-semibold text-slate-900">{studySetTitle}</p>
        </div>
        <span
          aria-live="polite"
          className="shrink-0 rounded-full bg-violet-100 px-3 py-1.5 text-sm font-semibold text-violet-800"
        >
          {currentIndex + 1} / {flashcards.length}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Flashcard progress"
        aria-valuemin={0}
        aria-valuemax={flashcards.length}
        aria-valuenow={currentIndex + 1}
        className="mb-6 h-2 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-violet-600 transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>

      <button
        type="button"
        onClick={() => setShowAnswer((visible) => !visible)}
        aria-label={showAnswer ? "Show prompt" : "Reveal answer"}
        className="flex min-h-[min(60vh,28rem)] w-full flex-col items-center justify-center rounded-3xl border border-violet-200 bg-white p-8 text-center shadow-lg shadow-violet-950/5 transition hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-700 sm:p-12"
      >
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">
          {showAnswer ? "Answer" : "Prompt"}
        </span>
        {showAnswer && (
          <span className="mt-6 text-sm text-slate-500">
            {flashcard.front}
          </span>
        )}
        <span className="mt-5 max-w-full break-words text-3xl font-semibold leading-tight text-slate-950 sm:text-4xl">
          {showAnswer ? flashcard.back : flashcard.front}
        </span>
        <span className="mt-10 inline-flex items-center gap-2 text-sm text-slate-500">
          <RotateCcw aria-hidden="true" className="size-4" />
          {showAnswer ? "Click to show the prompt" : "Click to reveal the answer"}
        </span>
      </button>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => moveToCard(currentIndex - 1)}
          disabled={currentIndex === 0}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Previous
        </button>
        <button
          type="button"
          onClick={() => moveToCard(currentIndex + 1)}
          disabled={currentIndex === flashcards.length - 1}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Next
          <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </div>
      {currentIndex === flashcards.length - 1 && (
        <p className="mt-4 text-center text-sm text-slate-500">
          You’re on the last card. Your session remains open so you can return
          to it later.
        </p>
      )}
    </section>
  );
}
