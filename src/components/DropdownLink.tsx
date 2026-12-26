"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

export type DropdownLinkItem =
  | {
      id: string;
      label: React.ReactNode;
      href: string;
      action?: never;
    }
  | {
      id: string;
      label: React.ReactNode;
      action: (formData: FormData) => void | Promise<void>;
      href?: never;
    };

type DropdownLinkProps = {
  label: React.ReactNode;
  items: DropdownLinkItem[];
  labelClassName?: string;
  inline?: boolean;
  onNavigate?: () => void;
};

export function DropdownLink({
  label,
  items,
  labelClassName,
  inline = false,
  onNavigate,
}: DropdownLinkProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || inline) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, inline]);

  return (
    <div
      ref={containerRef}
      className={inline ? "w-full" : "relative inline-block text-left"}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center cursor-pointer ${
          inline ? "w-full justify-between" : ""
        } ${labelClassName || ""}`}
      >
        <div>{label}</div>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className={
            inline
              ? "mt-2 flex flex-col gap-1 border-l-2 border-violet-200"
              : "absolute right-0 z-20 mt-2 w-48 rounded-md border border-zinc-200 bg-white shadow-md"
          }
        >
          {items.map((item) =>
            item.action ? (
              <form key={item.id} action={item.action}>
                <button
                  type="submit"
                  role="menuitem"
                  className="flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-left text-sm transition hover:bg-zinc-100"
                >
                  {item.label}
                </button>
              </form>
            ) : (
              <Link
                key={item.id}
                href={item.href}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                }}
                className="flex w-full items-center rounded-lg px-3 py-2 text-sm transition hover:bg-zinc-100"
              >
                {item.label}
              </Link>
            ),
          )}
        </div>
      )}
    </div>
  );
}