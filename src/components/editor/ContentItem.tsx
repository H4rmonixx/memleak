"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { FlashcardThumbnail } from "@/components/dashboard/FlashcardThumbnail";
import type { EditableFlashcard } from "@/components/dashboard/types";
import { CARD_STYLES } from "@/components/editor/cardStyles";
import { EditItemForm } from "@/components/editor/EditItemForm";
import { LogoTile } from "@/components/LogoTile";

/** A row with an item, replaced by a form while it is edited. */
export function ContentItem({
  studySetId,
  flashcard,
  number,
}: {
  studySetId: number;
  flashcard: EditableFlashcard;
  number: number;
}) {
  const [editing, setEditing] = useState(false);
  const [wasEdited, setWasEdited] = useState(false);

  if (editing) {
    return (
      <li>
        <EditItemForm
          studySetId={studySetId}
          flashcard={flashcard}
          number={number}
          onClose={() => {
            setEditing(false);
            setWasEdited(true);
          }}
        />
      </li>
    );
  }

  const [front, back] = (["front", "back"] as const).map((side) => ({
    text: flashcard[side],
    image: flashcard.images.find((image) => image.side === side),
  }));

  return (
    <li
      className={`${CARD_STYLES} group relative grid grid-cols-[2.125rem_minmax(0,1fr)_1rem] items-center gap-x-4 gap-y-2 border-slate-200 p-4 transition hover:border-violet-300 hover:shadow-md sm:grid-cols-[2.125rem_minmax(0,1fr)_minmax(0,1fr)_1rem] sm:gap-x-6 sm:px-6`}
    >
      <span className="row-span-2 self-start sm:row-span-1 sm:self-center">
        <LogoTile>{number}</LogoTile>
      </span>
      <div className="flex min-w-0 items-center gap-3">
        {front.image && (
          <span className="relative z-10 inline-flex">
            <FlashcardThumbnail image={front.image} text={front.text} />
          </span>
        )}
        {/* Covers the whole row; photos stay clickable above it. */}
        <button
          type="button"
          aria-label={`Edit item ${number}: ${front.text}`}
          autoFocus={wasEdited}
          onClick={() => setEditing(true)}
          className="min-w-0 cursor-pointer text-left font-medium text-slate-900 outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-violet-700"
        >
          <span className="line-clamp-2 wrap-anywhere">{front.text}</span>
        </button>
      </div>
      <Pencil
        aria-hidden="true"
        className="size-4 text-slate-300 transition-colors group-hover:text-violet-700 sm:order-last"
      />
      <div className="col-start-2 flex min-w-0 items-center gap-3 border-slate-200 sm:col-start-auto sm:min-h-10 sm:border-l sm:pl-6">
        {back.image && (
          <span className="relative z-10 inline-flex">
            <FlashcardThumbnail image={back.image} text={back.text} />
          </span>
        )}
        <p className="line-clamp-2 min-w-0 wrap-anywhere text-slate-600">
          {back.text}
        </p>
      </div>
    </li>
  );
}
