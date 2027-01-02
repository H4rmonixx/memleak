"use client";

import { useState, type MouseEvent } from "react";
import { DiscardChangesModal } from "@/components/editor/DiscardChangesModal";
import { hasUnsavedChanges } from "@/lib/unsavedChanges";

/** Closes a form, asking first when it has unsaved changes. */
export function useCloseForm(onClose: () => void) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  return {
    requestClose: (event: MouseEvent<HTMLButtonElement>) => {
      const { form } = event.currentTarget;
      if (form && hasUnsavedChanges(form)) {
        setConfirmingDiscard(true);
      } else {
        onClose();
      }
    },
    discardModal: confirmingDiscard && (
      <DiscardChangesModal
        onDiscard={onClose}
        onKeep={() => setConfirmingDiscard(false)}
      />
    ),
  };
}
