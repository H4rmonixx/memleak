"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ConfirmationModal({
  title,
  description,
  confirmLabel = "Yes",
  cancelLabel = "No",
  confirmButtonType = "button",
  isPending = false,
  error,
  variant = "default",
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmButtonType?: "button" | "submit";
  isPending?: boolean;
  error?: string | null;
  variant?: "default" | "danger";
  onConfirm?: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      title={title}
      description={description}
      size="sm"
      showCloseButton={false}
      dismissible={!isPending}
      onClose={onCancel}
    >
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}
      <div className="flex justify-end gap-3">
        <Button
          variant="secondary"
          onClick={onCancel}
          disabled={isPending}
          autoFocus
        >
          {cancelLabel}
        </Button>
        <Button
          type={confirmButtonType}
          variant={variant === "danger" ? "danger" : "primary"}
          onClick={onConfirm}
          disabled={isPending}
        >
          {isPending ? "Please wait…" : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
