"use client";

import { useState } from "react";
import { SearchInput } from "@/components/SearchInput";
import { countNoun } from "@/components/dashboard/countNoun";
import type { DashboardStudySet } from "@/components/dashboard/types";

export function FlashcardPreview({
  flashcards,
}: {
  flashcards: DashboardStudySet["flashcards"];
}) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const filteredFlashcards = flashcards.filter(
    (flashcard) =>
      flashcard.front.toLocaleLowerCase().includes(query) ||
      flashcard.back.toLocaleLowerCase().includes(query),
  );

  return (
    <section aria-labelledby="flashcards-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3
          id="flashcards-title"
          className="text-lg font-semibold text-slate-900"
        >
          Words and Translations
        </h3>
        <span className="text-sm text-slate-500">
          {flashcards.length}{" "}
          {countNoun(flashcards.length, "card", "cards")}
        </span>
      </div>

      {flashcards.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          This study set does not contain any flashcards yet.
        </p>
      ) : (
        <>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search words or translations..."
            ariaLabel="Search flashcards"
            labelClassName="relative mb-3 block"
            inputClassName="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
          <div className="grid grid-cols-2 gap-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Front</span>
            <span>Back</span>
          </div>
          <div className="mt-2 max-h-[min(22rem,45vh)] space-y-2 overflow-y-auto overscroll-contain pr-1">
            {filteredFlashcards.length > 0 ? (
              filteredFlashcards.map((flashcard) => (
                <div
                  key={flashcard.id}
                  className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                >
                  <p className="break-words font-medium text-slate-900">
                    {flashcard.front}
                  </p>
                  <p className="break-words text-slate-600">
                    {flashcard.back}
                  </p>
                </div>
              ))
            ) : (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No flashcards match your search.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
