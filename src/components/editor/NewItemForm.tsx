"use client";

import { useEffect, type RefObject } from "react";
import { Plus } from "lucide-react";
import {
  createFlashcardAction,
  type FlashcardActionState,
} from "@/app/actions/study-sets";
import { ActionFeedback } from "@/components/editor/ActionFeedback";
import { OPEN_CARD_STYLES } from "@/components/editor/cardStyles";
import { ItemFields, MoreOptions } from "@/components/editor/ItemFields";
import { useCloseForm } from "@/components/editor/useCloseForm";
import { LogoTile } from "@/components/LogoTile";
import { Button } from "@/components/ui/Button";
import { useSaveForm } from "@/hooks/useSaveForm";

const initialState: FlashcardActionState = { error: null, message: null };

export function NewItemForm({
  formRef,
  studySetId,
  onClose,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  studySetId: number;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useSaveForm(
    formRef,
    createFlashcardAction,
    initialState,
  );
  const { requestClose, discardModal } = useCloseForm(onClose);

  // Ready for the next item, so that many can be typed in a row.
  useEffect(() => {
    if (state.message) {
      formRef.current?.querySelector("textarea")?.focus();
    }
  }, [state, formRef]);

  return (
    <>
      <form
        ref={formRef}
        action={formAction}
        aria-label="New item"
        data-unsaved={state.values ? "" : undefined}
        className={OPEN_CARD_STYLES}
      >
        <input type="hidden" name="studySetId" value={studySetId} />
        <div className="mb-5 flex items-center gap-4">
          <LogoTile>
            <Plus aria-hidden="true" className="size-4" />
          </LogoTile>
          <h3 className="font-semibold text-slate-950">New item</h3>
        </div>
        <ItemFields values={state.values} />
        <MoreOptions values={state.values} />
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <ActionFeedback state={state} />
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={requestClose}
          >
            Close
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Adding…" : "Add"}
          </Button>
        </div>
      </form>
      {discardModal}
    </>
  );
}
