"use client";

import type { KeyboardEvent } from "react";
import { ChevronRight } from "lucide-react";
import type { FlashcardFormValues } from "@/app/actions/study-sets";
import type { FlashcardImage } from "@/components/dashboard/types";
import { FlashcardImageField } from "@/components/editor/FlashcardImageField";
import { TextareaField } from "@/components/ui/Input";
import {
  MAX_EXPLANATION_LENGTH,
  MAX_FLASHCARD_SIDE_LENGTH,
} from "@/lib/study/study-set-validation";

const SIDES = [
  {
    side: "front",
    label: "Prompt",
    imageName: "frontImage",
    removeName: "removeFrontImage",
  },
  {
    side: "back",
    label: "Answer",
    imageName: "backImage",
    removeName: "removeBackImage",
  },
] as const;

/** The text and photo of both sides of an item. */
export function ItemFields({
  values,
  images = [],
}: {
  values?: FlashcardFormValues;
  images?: FlashcardImage[];
}) {
  // Enter saves, as in a single-line field; long text wraps on its own.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {SIDES.map(({ side, label, imageName, removeName }) => (
        <div key={side} className="min-w-0">
          <TextareaField
            label={label}
            name={side}
            rows={2}
            autoFocus={side === "front"}
            required
            maxLength={MAX_FLASHCARD_SIDE_LENGTH}
            defaultValue={values?.[side]}
            onKeyDown={handleKeyDown}
          />
          <FlashcardImageField
            label={`${label} photo`}
            name={imageName}
            removeName={removeName}
            image={images.find((image) => image.side === side)}
            text={values?.[side] ?? ""}
          />
        </div>
      ))}
    </div>
  );
}

/** The optional fields of an item, collapsed at first. */
export function MoreOptions({
  values,
  summary,
}: {
  values?: FlashcardFormValues;
  summary?: string;
}) {
  return (
    <details className="group mt-2">
      <summary className="-ml-1 inline-flex cursor-pointer list-none flex-wrap items-center gap-1.5 rounded-lg p-1 text-xs font-semibold text-slate-500 transition hover:text-violet-800 focus-visible:outline-2 focus-visible:outline-violet-700 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-3.5 transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        More options
        {summary && <span className="font-normal">({summary})</span>}
      </summary>
      <div className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <TextareaField
          label="Other correct answers, one per line"
          name="acceptedAnswers"
          rows={2}
          defaultValue={values?.acceptedAnswers}
        />
        <TextareaField
          label="Wrong answers for a quiz, one per line"
          name="wrongAnswers"
          rows={2}
          defaultValue={values?.wrongAnswers}
        />
        <TextareaField
          label="Explanation, shown after answering"
          name="explanation"
          rows={2}
          maxLength={MAX_EXPLANATION_LENGTH}
          defaultValue={values?.explanation}
          className="sm:col-span-2"
        />
      </div>
    </details>
  );
}
