import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { visiblePages } from "@/lib/pagination";

/** Page numbers with previous and next; hidden when there is only one page. */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  ariaLabel,
  className = "",
}: {
  /** Starts at 1. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  ariaLabel: string;
  className?: string;
}) {
  if (pageCount <= 1) {
    return null;
  }

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex items-center justify-center gap-1 text-sm sm:justify-end ${className}`}
    >
      <PageButton
        ariaLabel="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </PageButton>

      {/* Not enough space for the numbers on a phone. */}
      <span className="px-3 text-slate-600 tabular-nums sm:hidden">
        Page {page} of {pageCount}
      </span>
      <ul className="hidden items-center gap-1 sm:flex">
        {visiblePages(page, pageCount).map((item, index) => (
          <li key={item === "gap" ? `gap-${index}` : item}>
            {item === "gap" ? (
              <span
                aria-hidden="true"
                className="inline-flex size-9 items-center justify-center text-slate-400"
              >
                …
              </span>
            ) : (
              <PageButton
                ariaLabel={`Page ${item}`}
                isCurrent={item === page}
                onClick={() => onPageChange(item)}
              >
                {item}
              </PageButton>
            )}
          </li>
        ))}
      </ul>

      <PageButton
        ariaLabel="Next page"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </PageButton>
    </nav>
  );
}

function PageButton({
  ariaLabel,
  isCurrent = false,
  disabled = false,
  onClick,
  children,
}: {
  ariaLabel: string;
  isCurrent?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-current={isCurrent ? "page" : undefined}
      disabled={disabled}
      onClick={isCurrent ? undefined : onClick}
      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 font-semibold tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-40 ${
        isCurrent
          ? "bg-violet-700 text-white"
          : "cursor-pointer text-slate-700 enabled:hover:bg-violet-50 enabled:hover:text-violet-800"
      }`}
    >
      {children}
    </button>
  );
}
