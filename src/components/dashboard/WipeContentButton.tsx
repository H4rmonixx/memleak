"use client";

import { startTransition, useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import {
  wipeContentAction,
  type StudySetActionState,
} from "@/app/actions/study-sets";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import { countNoun } from "@/components/dashboard/countNoun";
import { Button } from "@/components/ui/Button";
import { actionFailure } from "@/lib/actionFailure";

/** Deletes all items of the set, after asking. */
export function WipeContentButton({
  studySetId,
  itemCount,
  onWiped,
}: {
  studySetId: number;
  itemCount: number;
  onWiped: (message: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, wipe, pending] = useActionState(
    async (): Promise<StudySetActionState> => {
      const result = await wipeContentAction(studySetId).catch(actionFailure);
      if (result.message !== null) {
        const { message } = result;
        // In a transition, to close together with the refreshed list.
        startTransition(() => {
          setConfirming(false);
          onWiped(message);
        });
      }
      return result;
    },
    { error: null, message: null },
  );
  const items = `${itemCount} ${countNoun(itemCount, "item", "items")}`;

  return (
    <>
      <Button variant="dangerOutline" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" className="size-4" />
        Wipe
      </Button>
      {confirming && (
        <ConfirmationModal
          title="Wipe all content?"
          description={`This permanently deletes ${items} from this set, together with their photos and learning progress. The set itself stays. This cannot be undone.`}
          confirmLabel={`Wipe ${items}`}
          cancelLabel="Cancel"
          variant="danger"
          isPending={pending}
          error={state.error}
          onConfirm={() => startTransition(wipe)}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
