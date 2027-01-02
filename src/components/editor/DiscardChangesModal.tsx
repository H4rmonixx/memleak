"use client";

import { ConfirmationModal } from "@/components/ConfirmationModal";

export function DiscardChangesModal({
  confirmLabel = "Discard changes",
  onDiscard,
  onKeep,
}: {
  confirmLabel?: string;
  onDiscard: () => void;
  onKeep: () => void;
}) {
  return (
    <ConfirmationModal
      title="You have unsaved changes"
      description="If you continue, they will be lost."
      confirmLabel={confirmLabel}
      cancelLabel="Keep editing"
      variant="danger"
      onConfirm={onDiscard}
      onCancel={onKeep}
    />
  );
}
