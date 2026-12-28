import type { ReactNode, MouseEvent } from "react";

export function ModalBackdrop({
  children,
  className = "",
  onClose,
  zIndex,
}: {
  children: ReactNode;
  className?: string;
  onClose?: () => void;
  zIndex?: number;
}) {
  function handleMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onClose?.();
    }
  }

  return (
    <div
      className={`fixed inset-0 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6 ${className}`}
      onMouseDown={onClose ? handleMouseDown : undefined}
      style={{ zIndex }}
    >
      {children}
    </div>
  );
}
