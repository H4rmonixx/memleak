"use client";

import { useEffect, useState } from "react";
import { SearchInput } from "@/components/SearchInput";
import { countNoun } from "@/components/dashboard/countNoun";
import { FlashcardThumbnail } from "@/components/dashboard/FlashcardThumbnail";
import type { FlashcardWithImages } from "@/components/dashboard/types";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";

const MAX_SKELETON_ROWS = 6;

export function FlashcardPreview({
  studySetId,
  flashcardCount,
}: {
  studySetId: number;
  flashcardCount: number;
}) {
  const [flashcards, setFlashcards] = useState<FlashcardWithImages[] | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadFlashcards() {
      try {
        const response = await fetch(`/api/study-sets/${studySetId}/flashcards`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("Could not load flashcards.");
        }
        setFlashcards(await response.json());
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      }
    }

    void loadFlashcards();
    return () => controller.abort();
  }, [studySetId]);

  const count = flashcards?.length ?? flashcardCount;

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
          {count} {countNoun(count, "card", "cards")}
        </span>
      </div>

      {failed ? (
        <Alert variant="error">
          Could not load flashcards. Close the preview and try again.
        </Alert>
      ) : flashcards === null ? (
        <FlashcardListSkeleton cardCount={flashcardCount} />
      ) : flashcards.length === 0 ? (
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
            className="mb-3"
          />
          <FlashcardList flashcards={flashcards} search={search} />
        </>
      )}
    </section>
  );
}

function FlashcardListSkeleton({ cardCount }: { cardCount: number }) {
  const rowCount = Math.min(Math.max(cardCount, 1), MAX_SKELETON_ROWS);

  return (
    <div role="status" aria-label="Loading flashcards" aria-busy="true">
      <Skeleton className="mb-3 h-10 w-full" />
      <div className="grid grid-cols-2 gap-3 px-4">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-4 w-12" />
      </div>
      <div className="mt-2 space-y-2">
        {Array.from({ length: rowCount }, (_, row) => (
          <div
            key={row}
            className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 px-4 py-3"
          >
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-5 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

function FlashcardList({
  flashcards,
  search,
}: {
  flashcards: FlashcardWithImages[];
  search: string;
}) {
  const query = search.trim().toLocaleLowerCase();
  const filteredFlashcards = flashcards.filter(
    (flashcard) =>
      flashcard.front.toLocaleLowerCase().includes(query) ||
      flashcard.back.toLocaleLowerCase().includes(query),
  );

  return (
    <>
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
              <FlashcardSide
                flashcard={flashcard}
                side="front"
                className="font-medium text-slate-900"
              />
              <FlashcardSide
                flashcard={flashcard}
                side="back"
                className="text-slate-600"
              />
            </div>
          ))
        ) : (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            No flashcards match your search.
          </p>
        )}
      </div>
    </>
  );
}

function FlashcardSide({
  flashcard,
  side,
  className,
}: {
  flashcard: FlashcardWithImages;
  side: "front" | "back";
  className: string;
}) {
  const image = flashcard.images.find((image) => image.side === side);

  return (
    <div className="flex min-w-0 items-start gap-3">
      {image && <FlashcardThumbnail image={image} text={flashcard[side]} />}
      <p className={`min-w-0 break-words ${className}`}>{flashcard[side]}</p>
    </div>
  );
}
