"use client";

import { useId, type MouseEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { useEscapeKey } from "@/hooks/useEscapeKey";

const SIZES = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
} as const;

export function Modal({
  title,
  description,
  size = "md",
  headerActions,
  showCloseButton = true,
  closeLabel = "Close dialog",
  dismissible = true,
  isActive = true,
  zIndex = 100,
  onClose,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  size?: keyof typeof SIZES;
  headerActions?: ReactNode;
  showCloseButton?: boolean;
  closeLabel?: string;
  /** Set to false while an action is pending to keep the modal open. */
  dismissible?: boolean;
  /** Set to false when another modal is stacked on top of this one. */
  isActive?: boolean;
  zIndex?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const descriptionId = useId();

  function close() {
    if (dismissible && isActive) {
      onClose();
    }
  }

  useEscapeKey(close);

  function handleBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      close();
    }
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-slate-950/50 p-3 transition-opacity duration-300 ease-out motion-reduce:transition-none sm:p-6 starting:opacity-0"
      onMouseDown={handleBackdropMouseDown}
      style={{ zIndex }}
    >
      <section
        role="dialog"
        aria-modal={isActive}
        inert={!isActive}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl transition-[translate] duration-300 ease-out motion-reduce:transition-none starting:translate-y-8 ${SIZES[size]}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="break-words text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
            >
              {title}
            </h2>
            {description && (
              <div
                id={descriptionId}
                className="mt-1 text-sm leading-6 text-slate-600"
              >
                {description}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            {showCloseButton && (
              <button
                type="button"
                aria-label={closeLabel}
                onClick={close}
                disabled={!dismissible}
                className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}
