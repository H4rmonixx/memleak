"use client";

import { useActionState } from "react";
import { Pin, PinOff } from "lucide-react";
import {
  togglePublicStudySetPinAction,
  type TogglePublicStudySetPinState,
} from "@/app/actions/public-study-set-pins";

const initialState: TogglePublicStudySetPinState = {
  error: null,
  studySetId: null,
};

export function PublicStudySetPinButton({
  studySetId,
  isPinned,
}: {
  studySetId: number;
  isPinned: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    togglePublicStudySetPinAction,
    initialState,
  );

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={formAction}>
        <input type="hidden" name="studySetId" value={studySetId} />
        <input
          type="hidden"
          name="operation"
          value={isPinned ? "unpin" : "pin"}
        />
        <button
          type="submit"
          disabled={pending}
          aria-label={
            isPinned ? "Unpin public study set" : "Pin public study set"
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-800 transition hover:border-violet-300 hover:bg-violet-100 disabled:cursor-wait disabled:opacity-60"
        >
          {isPinned ? (
            <PinOff aria-hidden="true" className="size-3.5" />
          ) : (
            <Pin aria-hidden="true" className="size-3.5" />
          )}
          {pending
            ? "Saving…"
            : isPinned
              ? "Unpin"
              : "Pin"}
        </button>
      </form>
      {state.error && state.studySetId === studySetId && (
        <p role="alert" className="max-w-44 text-right text-xs text-rose-700">
          {state.error}
        </p>
      )}
    </div>
  );
}
