"use client";

import { useActionState } from "react";
import { Pin, PinOff } from "lucide-react";
import {
  togglePublicStudySetPinAction,
  type TogglePublicStudySetPinState,
} from "@/app/actions/public-study-set-pins";
import { Button } from "@/components/ui/Button";

const initialState: TogglePublicStudySetPinState = {
  error: null,
  studySetId: null,
};

export function PublicStudySetPinButton({
  studySetId,
  isPinned,
  isRefreshing,
}: {
  studySetId: number;
  isPinned: boolean;
  /** The list is loading again after a change. */
  isRefreshing: boolean;
}) {
  const [state, formAction, saving] = useActionState(
    togglePublicStudySetPinAction,
    initialState,
  );

  // After saving, isPinned is old until the list loads again.
  const pending =
    saving || (isRefreshing && state.studySetId !== null && !state.error);

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={formAction}>
        <input type="hidden" name="studySetId" value={studySetId} />
        <input
          type="hidden"
          name="operation"
          value={isPinned ? "unpin" : "pin"}
        />
        <Button
          type="submit"
          variant="accent"
          size="xs"
          disabled={pending}
          aria-label={
            isPinned ? "Unpin public study set" : "Pin public study set"
          }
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
        </Button>
      </form>
      {state.error && state.studySetId === studySetId && (
        <p role="alert" className="max-w-44 text-right text-xs text-rose-700">
          {state.error}
        </p>
      )}
    </div>
  );
}
