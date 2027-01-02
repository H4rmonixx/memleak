"use client";

import { startTransition, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import {
  updateFlashcardAction,
  type FlashcardActionState,
} from "@/app/actions/study-sets";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import type { EditableFlashcard } from "@/components/dashboard/types";
import { ActionFeedback } from "@/components/editor/ActionFeedback";
import { OPEN_CARD_STYLES } from "@/components/editor/cardStyles";
import { ItemFields, MoreOptions } from "@/components/editor/ItemFields";
import { useCloseForm } from "@/components/editor/useCloseForm";
import { LogoTile } from "@/components/LogoTile";
import { Button } from "@/components/ui/Button";
import { useSaveForm } from "@/hooks/useSaveForm";
import { countNoun } from "@/lib/countNoun";

const initialState: FlashcardActionState = { error: null, message: null };

export function EditItemForm({
  studySetId,
  flashcard,
  number,
  onClose,
}: {
  studySetId: number;
  flashcard: EditableFlashcard;
  number: number;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useSaveForm(
    formRef,
    async (previousState: FlashcardActionState, formData: FormData) => {
      const result = await updateFlashcardAction(previousState, formData);
      if (!result.error) {
        // In a transition, to close together with the refreshed list.
        startTransition(onClose);
      }
      return result;
    },
    initialState,
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { requestClose, discardModal } = useCloseForm(onClose);
  const values = state.values ?? {
    front: flashcard.front,
    back: flashcard.back,
    acceptedAnswers: flashcard.acceptedAnswers.join("\n"),
    wrongAnswers: flashcard.wrongAnswers.join("\n"),
    explanation: flashcard.explanation ?? "",
  };

  function deleteItem() {
    const formData = new FormData();
    formData.set("studySetId", String(studySetId));
    formData.set("flashcardId", String(flashcard.id));
    formData.set("intent", "delete");
    startTransition(() => formAction(formData));
    setConfirmingDelete(false);
  }

  return (
    <>
      <form
        ref={formRef}
        action={formAction}
        aria-label={`Item ${number}`}
        data-unsaved={state.values ? "" : undefined}
        className={OPEN_CARD_STYLES}
      >
        <input type="hidden" name="studySetId" value={studySetId} />
        <input type="hidden" name="flashcardId" value={flashcard.id} />
        <input type="hidden" name="intent" value="save" />
        <div className="mb-5 flex items-center gap-4">
          <LogoTile>{number}</LogoTile>
          <h3 className="font-semibold text-slate-950">Edit item</h3>
        </div>
        <ItemFields values={values} images={flashcard.images} />
        <MoreOptions values={values} summary={optionsSummary(flashcard)} />
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <Button
            variant="dangerGhost"
            size="sm"
            disabled={pending}
            onClick={() => setConfirmingDelete(true)}
            className="-ml-3 mr-auto"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Delete
          </Button>
          <ActionFeedback state={state} />
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={requestClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
      {discardModal}
      {confirmingDelete && (
        <ConfirmationModal
          title="Delete this item?"
          description={`“${flashcard.front}” will be deleted together with its photos and everyone’s study progress. This cannot be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          variant="danger"
          onConfirm={deleteItem}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}

/** Tells what is filled in while the options are collapsed. */
function optionsSummary({
  acceptedAnswers,
  wrongAnswers,
  explanation,
}: EditableFlashcard) {
  const accepted = acceptedAnswers.length;
  const wrong = wrongAnswers.length;

  return [
    accepted > 0 &&
      `${accepted} other correct ${countNoun(accepted, "answer", "answers")}`,
    wrong > 0 && `${wrong} wrong ${countNoun(wrong, "answer", "answers")}`,
    explanation && "explanation",
  ]
    .filter(Boolean)
    .join(", ");
}
