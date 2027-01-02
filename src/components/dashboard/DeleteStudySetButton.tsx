"use client";

import { startTransition, useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import {
  deleteStudySetAction,
  type StudySetActionState,
} from "@/app/actions/study-sets";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import { countNoun } from "@/components/dashboard/countNoun";
import { Button } from "@/components/ui/Button";
import { actionFailure } from "@/lib/actionFailure";

/** Deletes the whole set, after asking, and goes to the dashboard. */
export function DeleteStudySetButton({
  studySetId,
  title,
  itemCount,
}: {
  studySetId: number;
  title: string;
  itemCount: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, deleteStudySet, pending] = useActionState(
    (): Promise<StudySetActionState> =>
      deleteStudySetAction(studySetId).catch(actionFailure),
    { error: null, message: null },
  );
  const items = `${itemCount} ${countNoun(itemCount, "item", "items")}`;

  return (
    <>
      <Button variant="dangerOutline" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" className="size-4" />
        Delete set
      </Button>
      {confirming && (
        <ConfirmationModal
          title="Delete this study set?"
          description={`This permanently deletes "${title}" with ${items}, photos, study sessions and learning progress, also for everyone else who uses it. This cannot be undone.`}
          confirmLabel="Yes, delete set"
          cancelLabel="No, keep it"
          variant="danger"
          isPending={pending}
          error={state.error}
          onConfirm={() => startTransition(deleteStudySet)}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
