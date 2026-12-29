"use client";

import { useActionState } from "react";
import {
  createStudySetAction,
  type CreateStudySetState,
} from "@/app/actions/study-sets";
import { StudySetDetailsFields } from "@/components/dashboard/StudySetDetailsFields";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const initialState: CreateStudySetState = { error: null };

export function CreateStudySetModal({ onClose }: { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(
    createStudySetAction,
    initialState,
  );

  return (
    <Modal
      title="Create a study set"
      description="Give your new study set a name. You can add flashcards next."
      dismissible={!pending}
      onClose={onClose}
    >
      <form action={formAction} className="space-y-4">
        <StudySetDetailsFields autoFocus />

        {state.error && <Alert variant="error">{state.error}</Alert>}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create and continue"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
