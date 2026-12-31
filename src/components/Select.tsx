import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { ChevronDown } from "lucide-react";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export type SelectOption<Value extends string> = {
  value: Value;
  label: string;
  disabled?: boolean;
};

const GAP = 4;
const MAX_LIST_HEIGHT = 240;

/** Places the list under its button, or above it when there is more space. */
function placeList(list: HTMLElement, button: HTMLElement) {
  const { top, bottom, left, width } = button.getBoundingClientRect();
  const spaceBelow = window.innerHeight - bottom - 2 * GAP;
  const spaceAbove = top - 2 * GAP;
  const neededHeight = Math.min(list.scrollHeight + 2, MAX_LIST_HEIGHT);
  const opensUp = spaceBelow < neededHeight && spaceAbove > spaceBelow;

  Object.assign(list.style, {
    left: `${left}px`,
    minWidth: `${width}px`,
    maxHeight: `${Math.min(opensUp ? spaceAbove : spaceBelow, MAX_LIST_HEIGHT)}px`,
    top: opensUp ? "auto" : `${bottom + GAP}px`,
    bottom: opensUp ? `${window.innerHeight - top + GAP}px` : "auto",
  });
}

export function Select<Value extends string>({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  disabled = false,
  className = "",
}: {
  id?: string;
  ariaLabel: string;
  value: Value;
  options: readonly SelectOption<Value>[];
  onChange: (value: Value) => void;
  disabled?: boolean;
  className?: string;
}) {
  const generatedId = useId();
  const controlId = id ?? `select-${generatedId}`;
  const listboxId = `${controlId}-options`;
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [isOpen]);

  // The list is a popover, so a scrolling container cannot cut it off.
  useLayoutEffect(() => {
    const list = listRef.current;
    const button = buttonRef.current;
    if (!isOpen || !list || !button) {
      return;
    }

    list.showPopover();
    placeList(list, button);

    // It does not move with its button, so it closes when the button moves.
    function closeOnScroll(event: Event) {
      if (event.target !== list) {
        setIsOpen(false);
      }
    }
    function closeOnResize() {
      setIsOpen(false);
    }

    document.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", closeOnResize);
    return () => {
      document.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", closeOnResize);
      list.hidePopover();
    };
  }, [isOpen]);

  useEscapeKey(() => setIsOpen(false), isOpen);

  function findEnabledIndex(startIndex: number, direction: 1 | -1) {
    if (options.length === 0) {
      return -1;
    }

    const normalizedStart =
      ((startIndex % options.length) + options.length) % options.length;
    for (let offset = 0; offset < options.length; offset += 1) {
      const index =
        (normalizedStart + direction * offset + options.length) %
        options.length;
      if (!options[index]?.disabled) {
        return index;
      }
    }

    return -1;
  }

  function selectOption(index: number) {
    const option = options[index];
    if (!option || option.disabled) {
      return;
    }

    onChange(option.value);
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) {
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) {
        setActiveIndex(
          selectedIndex >= 0
            ? selectedIndex
            : findEnabledIndex(direction === 1 ? 0 : options.length - 1, direction),
        );
        setIsOpen(true);
      } else {
        setActiveIndex(findEnabledIndex(activeIndex + direction, direction));
      }
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      if (isOpen) {
        event.preventDefault();
        setActiveIndex(
          findEnabledIndex(
            event.key === "Home" ? 0 : options.length - 1,
            event.key === "Home" ? 1 : -1,
          ),
        );
      }
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (isOpen) {
        selectOption(activeIndex);
      } else {
        setActiveIndex(selectedIndex);
        setIsOpen(true);
      }
    }
  }

  const selectedOption = options.find((option) => option.value === value);

  return (
    <div ref={containerRef} className={`relative inline-flex ${className}`}>
      <button
        ref={buttonRef}
        id={controlId}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          isOpen && activeIndex >= 0
            ? `${listboxId}-option-${activeIndex}`
            : undefined
        }
        disabled={disabled}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            setActiveIndex(selectedIndex);
            setIsOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
        className="inline-flex h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-800 shadow-sm outline-none transition hover:border-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span>{selectedOption?.label ?? "Select an option"}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-slate-500 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      <ul
        ref={listRef}
        id={listboxId}
        popover="manual"
        role="listbox"
        aria-label={ariaLabel}
        className="fixed inset-auto overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
      >
        {options.map((option, index) => (
          <li
            key={option.value}
            id={`${listboxId}-option-${index}`}
            role="option"
            aria-selected={option.value === value}
            aria-disabled={option.disabled || undefined}
            onPointerMove={() => {
              if (!option.disabled) {
                setActiveIndex(index);
              }
            }}
            onClick={() => selectOption(index)}
            className={`rounded-md px-3 py-2 text-sm ${
              option.disabled
                ? "cursor-not-allowed text-slate-400"
                : index === activeIndex
                  ? "cursor-pointer bg-violet-50 text-violet-900"
                  : "cursor-pointer text-slate-800 hover:bg-slate-50"
            }`}
          >
            {option.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
