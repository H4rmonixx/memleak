"use client";

import {
  Suspense,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export type DropdownButtonItem = {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
} & (
  | {
      href: string;
      action?: never;
      fields?: never;
    }
  | {
      action: (formData: FormData) => void | Promise<void>;
      fields?: readonly { name: string; value: string }[];
      href?: never;
      onSelect?: never;
    }
  | {
      onSelect: () => void;
      action?: never;
      fields?: never;
      href?: never;
    }
);

type DropdownButtonProps = {
  label: ReactNode;
  /** With a promise, an open menu shows up once the items are loaded. */
  items: DropdownButtonItem[] | Promise<DropdownButtonItem[]>;
  ariaLabel?: string;
  buttonClassName?: string;
  menuClassName?: string;
  itemClassName?: string;
  inline?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showChevron?: boolean;
  onNavigate?: () => void;
};

export function DropdownButton({
  label,
  items,
  ariaLabel,
  buttonClassName = "",
  menuClassName,
  itemClassName,
  inline = false,
  open: controlledOpen,
  onOpenChange,
  showChevron = true,
  onNavigate,
}: DropdownButtonProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const updateOpen = useCallback((nextOpen: boolean) => {
    if (controlledOpen === undefined) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  }, [controlledOpen, onOpenChange]);

  useEffect(() => {
    if (!open || inline) {
      return;
    }

    function closeOnOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        updateOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [inline, open, updateOpen]);

  useEscapeKey(() => {
    updateOpen(false);
    if (inline) {
      onNavigate?.();
    } else {
      triggerRef.current?.focus();
    }
  }, open);

  return (
    <div
      ref={containerRef}
      className={inline ? "w-full" : "relative inline-block text-left"}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => updateOpen(!open)}
        className={`inline-flex cursor-pointer items-center ${
          inline ? "w-full justify-between" : ""
        } ${buttonClassName}`}
      >
        {label}
        {showChevron && (
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {open && (
        <Suspense>
          <DropdownMenu
            items={items}
            inline={inline}
            menuClassName={menuClassName}
            itemClassName={itemClassName}
            onClose={() => {
              updateOpen(false);
              onNavigate?.();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

function DropdownMenu({
  items,
  inline,
  menuClassName,
  itemClassName,
  onClose,
}: Pick<
  DropdownButtonProps,
  "items" | "inline" | "menuClassName" | "itemClassName"
> & { onClose: () => void }) {
  const loadedItems = Array.isArray(items) ? items : use(items);

  return (
    <div
      role="menu"
      className={
        menuClassName ??
        (inline
          ? "mt-2 flex flex-col gap-1 border-violet-200"
          : "absolute right-0 z-20 mt-2 w-48 rounded-md border border-zinc-200 bg-white shadow-md")
      }
    >
      {loadedItems.map((item) =>
        item.action ? (
          <form
            key={item.id}
            action={item.action}
            // Not in the button's onClick: that would remove the form
            // before the browser submits it.
            onSubmit={onClose}
          >
            {item.fields?.map((field) => (
              <input
                key={field.name}
                type="hidden"
                name={field.name}
                value={field.value}
              />
            ))}
            <button
              type="submit"
              role="menuitem"
              className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-zinc-100 ${itemClassName ?? ""}`}
            >
              {item.icon && (
                <span
                  aria-hidden="true"
                  className="flex shrink-0 items-center"
                >
                  {item.icon}
                </span>
              )}
              {item.label}
            </button>
          </form>
        ) : "onSelect" in item ? (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              item.onSelect();
            }}
            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-zinc-100 ${itemClassName ?? ""}`}
          >
            {item.icon && (
              <span
                aria-hidden="true"
                className="flex shrink-0 items-center"
              >
                {item.icon}
              </span>
            )}
            {item.label}
          </button>
        ) : (
          <Link
            key={item.id}
            href={item.href}
            role="menuitem"
            onClick={onClose}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition hover:bg-zinc-100 ${itemClassName ?? ""}`}
          >
            {item.icon && (
              <span
                aria-hidden="true"
                className="flex shrink-0 items-center"
              >
                {item.icon}
              </span>
            )}
            {item.label}
          </Link>
        ),
      )}
    </div>
  );
}
