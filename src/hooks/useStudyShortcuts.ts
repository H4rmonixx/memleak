import { useEffect, useEffectEvent, useRef } from "react";
import { hasOpenLayer } from "@/hooks/useEscapeKey";

const EDITABLE = "input, textarea, select, [contenteditable]";
const PRESSED_WITH_SPACE = "button, a, summary";

/** Space, ArrowLeft and ArrowRight anywhere on the page. */
export function useStudyShortcuts(shortcuts: {
  onSpace: () => void;
  onLeft?: () => void;
  onRight?: () => void;
}) {
  const focusedWithKeyboard = useRef<EventTarget | null>(null);

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event;
    if (
      (key !== " " && key !== "ArrowLeft" && key !== "ArrowRight") ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      hasOpenLayer() ||
      !(target instanceof HTMLElement) ||
      target.closest(EDITABLE)
    ) {
      return;
    }

    const focusedControl = target.closest<HTMLElement>(PRESSED_WITH_SPACE);
    if (key === " " && focusedControl) {
      // Reached with Tab: Space presses the control, as usual.
      if (focusedControl === focusedWithKeyboard.current) {
        return;
      }
      // Only clicked before: Space must not press it again.
      focusedControl.blur();
    }

    // Also stops Space from scrolling the page.
    event.preventDefault();
    // A held key counts once.
    if (event.repeat) {
      return;
    }
    if (key === " ") {
      shortcuts.onSpace();
    } else if (key === "ArrowLeft") {
      shortcuts.onLeft?.();
    } else {
      shortcuts.onRight?.();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);
    // Checked when focus arrives: later any key press makes a clicked control
    // match :focus-visible too.
    function handleFocusIn({ target }: FocusEvent) {
      focusedWithKeyboard.current =
        target instanceof HTMLElement && target.matches(":focus-visible")
          ? target
          : null;
    }

    document.addEventListener("keydown", listener);
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      document.removeEventListener("keydown", listener);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, []);
}
