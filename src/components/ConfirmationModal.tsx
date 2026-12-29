"use client";

import { useId } from "react";
import { ModalBackdrop } from "@/components/ModalBackdrop";
import { useEscapeKey } from "@/hooks/useEscapeKey";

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
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();

  useEscapeKey(onCancel, !isPending);

  return (
    <ModalBackdrop
      className="z-[100]"
      onClose={isPending ? undefined : onCancel}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <h2
          id={titleId}
          className="text-lg font-bold tracking-tight text-slate-950"
        >
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-sm leading-6 text-slate-600">
          {description}
        </p>
        {error && (
          <p
            id={errorId}
            role="alert"
            className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
          >
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            autoFocus
            className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type={confirmButtonType}
            onClick={onConfirm}
            disabled={isPending}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60 ${
              variant === "danger"
                ? "bg-rose-600 hover:bg-rose-700 focus-visible:outline-rose-700"
                : "bg-violet-700 hover:bg-violet-800 focus-visible:outline-violet-700"
            }`}
          >
            {isPending ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </section>
    </ModalBackdrop>
  );
}
