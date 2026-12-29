import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary:
    "bg-violet-700 text-white hover:bg-violet-800 focus-visible:outline-violet-700",
  secondary:
    "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-violet-700",
  accent:
    "border border-violet-200 bg-white text-violet-800 hover:border-violet-400 hover:bg-violet-50 focus-visible:outline-violet-700",
  danger:
    "bg-rose-600 text-white hover:bg-rose-700 focus-visible:outline-rose-700",
  dangerOutline:
    "border border-rose-500 bg-white text-rose-700 hover:border-rose-600 hover:bg-rose-50 focus-visible:outline-rose-700",
  ghost:
    "text-slate-500 hover:bg-violet-50 hover:text-violet-800 focus-visible:outline-violet-700",
  dangerGhost: "text-rose-700 hover:bg-rose-50 focus-visible:outline-rose-700",
} as const;

const SIZES = {
  xs: "gap-1.5 px-3 py-2 text-xs",
  sm: "gap-2 px-3 py-2 text-sm",
  md: "gap-2 px-4 py-2.5 text-sm",
} as const;

type ButtonStyleOptions = {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  className?: string;
};

/** Button look for elements that are not buttons, such as links. */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className = "",
}: ButtonStyleOptions = {}) {
  return `inline-flex cursor-pointer items-center justify-center rounded-lg font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleOptions) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      {...props}
    />
  );
}
