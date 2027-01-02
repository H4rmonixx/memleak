import type { ReactNode } from "react";

/** Shown in place of a list with nothing in it. */
export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
      {children}
    </p>
  );
}
