"use client";

import { useActionState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import {
  createFlashcardAction,
  updateFlashcardAction,
  updateStudySetAction,
  type StudySetActionState,
} from "@/app/actions/study-sets";
import type { DashboardStudySet } from "@/components/dashboard/types";

const initialState: StudySetActionState = {
  error: null,
  message: null,
};

export function StudySetEditor({
  studySet,
}: {
  studySet: Pick<DashboardStudySet, "id" | "title" | "description" | "flashcards">;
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
          <label className="block text-sm font-medium text-slate-800">
            Name
            <input
              name="title"
              type="text"
              required
              maxLength={120}
              defaultValue={studySet.title}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block text-sm font-medium text-slate-800">
            Description <span className="font-normal text-slate-500">(optional)</span>
            <textarea
              name="description"
              rows={3}
              maxLength={1000}
              defaultValue={studySet.description ?? ""}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <ActionFeedback state={detailsState} />
          <button
            type="submit"
            disabled={detailsPending}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
          >
            <Save aria-hidden="true" className="size-4" />
            {detailsPending ? "Saving…" : "Save details"}
          </button>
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
            {studySet.flashcards.length === 1 ? "card" : "cards"}
          </span>
        </div>

        <form action={createFlashcard} className="mb-6 rounded-lg bg-violet-50 p-4">
          <input type="hidden" name="studySetId" value={studySet.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-800">
              Front
              <input
                name="front"
                required
                maxLength={500}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              />
            </label>
            <label className="block text-sm font-medium text-slate-800">
              Back
              <input
                name="back"
                required
                maxLength={500}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              />
            </label>
          </div>
          <ActionFeedback state={createState} />
          <button
            type="submit"
            disabled={createPending}
            className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-violet-300 bg-white px-3 py-2 text-sm font-semibold text-violet-800 transition hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
          >
            <Plus aria-hidden="true" className="size-4" />
            {createPending ? "Adding…" : "Add flashcard"}
          </button>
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
  flashcard: DashboardStudySet["flashcards"][number];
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
        <button
          type="submit"
          name="intent"
          value="delete"
          disabled={pending}
          formNoValidate
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-700 disabled:cursor-wait disabled:opacity-60"
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
          Delete
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Front
          <input
            name="front"
            required
            maxLength={500}
            defaultValue={flashcard.front}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Back
          <input
            name="back"
            required
            maxLength={500}
            defaultValue={flashcard.back}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
          />
        </label>
      </div>
      <ActionFeedback state={state} />
      <button
        type="submit"
        name="intent"
        value="save"
        disabled={pending}
        className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
      >
        <Save aria-hidden="true" className="size-4" />
        {pending ? "Saving…" : "Save card"}
      </button>
    </form>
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
