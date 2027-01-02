import type { ReactNode } from "react";

const VARIANTS = {
  error: "border-rose-200 bg-rose-50 text-rose-800",
  info: "border-violet-200 bg-violet-50 text-violet-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
} as const;

export function Alert({
  variant,
  id,
  className = "",
  children,
}: {
  variant: keyof typeof VARIANTS;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-lg border px-3 py-2 text-sm ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </p>
  );
}
