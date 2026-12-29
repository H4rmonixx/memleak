import type { ReactNode } from "react";

/** The tilted card from the logo, used as a frame for a number or an icon. */
export function LogoTile({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-flex h-10 w-8.5 shrink-0 items-center justify-center text-xs font-bold text-violet-700">
      <svg
        viewBox="0 0 23.562208 27.968788"
        aria-hidden="true"
        className="absolute inset-0 size-full"
      >
        <path
          d="M 21.98,26.177 2.4216,27.436 0.5325,0.5325 23.03,2.981 Z"
          fill="#ffffff"
          stroke="#6d28d9"
          strokeWidth="1.065"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}
