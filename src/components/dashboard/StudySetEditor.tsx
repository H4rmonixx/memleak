"use client";

import { useActionState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import {
  createFlashcardAction,
  updateFlashcardAction,
  updateStudySetAction,
  type StudySetActionState,
} from "@/app/actions/study-sets";
import { countNoun } from "@/components/dashboard/countNoun";
import { StudySetDetailsFields } from "@/components/dashboard/StudySetDetailsFields";
import type {
  DashboardStudySet,
  StudySetFlashcard,
} from "@/components/dashboard/types";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { MAX_FLASHCARD_SIDE_LENGTH } from "@/lib/study/study-set-validation";

const initialState: StudySetActionState = {
  error: null,
  message: null,
};

export function StudySetEditor({
  studySet,
}: {
  studySet: Pick<DashboardStudySet, "id" | "title" | "description"> & {
    flashcards: StudySetFlashcard[];
  };
}) {
  const [detailsState, saveDetails, detailsPending] = useActionState(
    updateStudySetAction,
    initialState,
  );
  const [createState, createFlashcard, createPending] = useActionState(
    createFlashcardAction,
    initialState,
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-xl font-semibold text-slate-950">Study set details</h2>
        <form action={saveDetails} className="mt-5 space-y-4">
          <input type="hidden" name="studySetId" value={studySet.id} />
          <StudySetDetailsFields
            title={studySet.title}
            description={studySet.description}
          />
          <ActionFeedback state={detailsState} />
          <Button type="submit" disabled={detailsPending}>
            <Save aria-hidden="true" className="size-4" />
            {detailsPending ? "Saving…" : "Save details"}
          </Button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">Flashcards</h2>
            <p className="mt-1 text-sm text-slate-600">
              Add and edit the front and back of each card.
            </p>
          </div>
          <span className="text-sm text-slate-500">
            {studySet.flashcards.length}{" "}
            {countNoun(studySet.flashcards.length, "card", "cards")}
          </span>
        </div>

        <form action={createFlashcard} className="mb-6 rounded-lg bg-violet-50 p-4">
          <input type="hidden" name="studySetId" value={studySet.id} />
          <FlashcardSidesFields />
          <ActionFeedback state={createState} />
          <Button
            type="submit"
            variant="accent"
            size="sm"
            disabled={createPending}
            className="mt-3"
          >
            <Plus aria-hidden="true" className="size-4" />
            {createPending ? "Adding…" : "Add flashcard"}
          </Button>
        </form>

        {studySet.flashcards.length > 0 ? (
          <ol className="space-y-4">
            {studySet.flashcards.map((flashcard, index) => (
              <li key={flashcard.id}>
                <FlashcardEditor
                  studySetId={studySet.id}
                  flashcard={flashcard}
                  index={index}
                />
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-600">
            This study set has no flashcards yet.
          </p>
        )}
      </section>
    </div>
  );
}

function FlashcardEditor({
  studySetId,
  flashcard,
  index,
}: {
  studySetId: number;
  flashcard: StudySetFlashcard;
  index: number;
}) {
  const [state, formAction, pending] = useActionState(
    updateFlashcardAction,
    initialState,
  );

  return (
    <form action={formAction} className="rounded-lg border border-slate-200 p-4">
      <input type="hidden" name="studySetId" value={studySetId} />
      <input type="hidden" name="flashcardId" value={flashcard.id} />
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-800">
          Flashcard {index + 1}
        </h3>
        <Button
          type="submit"
          variant="dangerGhost"
          size="xs"
          name="intent"
          value="delete"
          disabled={pending}
          formNoValidate
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
          Delete
        </Button>
      </div>
      <FlashcardSidesFields front={flashcard.front} back={flashcard.back} />
      <ActionFeedback state={state} />
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        name="intent"
        value="save"
        disabled={pending}
        className="mt-3"
      >
        <Save aria-hidden="true" className="size-4" />
        {pending ? "Saving…" : "Save card"}
      </Button>
    </form>
  );
}

function FlashcardSidesFields({
  front,
  back,
}: {
  front?: string;
  back?: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <InputField
        label="Front"
        name="front"
        required
        maxLength={MAX_FLASHCARD_SIDE_LENGTH}
        defaultValue={front}
      />
      <InputField
        label="Back"
        name="back"
        required
        maxLength={MAX_FLASHCARD_SIDE_LENGTH}
        defaultValue={back}
      />
    </div>
  );
}

function ActionFeedback({ state }: { state: StudySetActionState }) {
  if (state.error) {
    return (
      <p role="alert" className="mt-3 text-sm text-rose-700">
        {state.error}
      </p>
    );
  }

  if (state.message) {
    return (
      <p role="status" className="mt-3 text-sm text-emerald-700">
        {state.message}
      </p>
    );
  }

  return null;
}
