"use client";

import { useActionState } from "react";
import { X } from "lucide-react";
import {
  createStudySetAction,
  type CreateStudySetState,
} from "@/app/actions/study-sets";
import { ModalBackdrop } from "@/components/ModalBackdrop";
import { useEscapeKey } from "@/hooks/useEscapeKey";

const initialState: CreateStudySetState = { error: null };

export function CreateStudySetModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    createStudySetAction,
    initialState,
  );

  useEscapeKey(onClose, !pending);

  return (
    <ModalBackdrop
      className="z-[70]"
      onClose={pending ? undefined : onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-study-set-title"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-study-set-title"
              className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
            >
              Create a study set
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Give your new study set a name. You can add flashcards next.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={pending}
            className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-50"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <form action={formAction} className="space-y-4">
          <label className="block text-sm font-medium text-slate-800">
            Name
            <input
              name="title"
              type="text"
              required
              maxLength={120}
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block text-sm font-medium text-slate-800">
            Description <span className="font-normal text-slate-500">(optional)</span>
            <textarea
              name="description"
              rows={3}
              maxLength={1000}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </label>

          {state.error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            >
              {state.error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="cursor-pointer rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Creating…" : "Create and continue"}
            </button>
          </div>
        </form>
      </section>
    </ModalBackdrop>
  );
}
