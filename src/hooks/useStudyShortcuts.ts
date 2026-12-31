import { useEffect, useEffectEvent, useRef } from "react";
import { hasOpenLayer } from "@/hooks/useEscapeKey";

const EDITABLE = "input, textarea, select, [contenteditable]";
const PRESSED_WITH_KEYS = "button, a, summary";

/**
 * Keys that work anywhere on the page, by `KeyboardEvent.key`; letters in
 * lower case.
 */
export function useStudyShortcuts(shortcuts: Record<string, () => void>) {
  const focusedWithKeyboard = useRef<EventTarget | null>(null);

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { target } = event;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const shortcut = Object.hasOwn(shortcuts, key) ? shortcuts[key] : undefined;
    if (
      !shortcut ||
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

    const focusedControl = target.closest<HTMLElement>(PRESSED_WITH_KEYS);
    if ((key === " " || key === "Enter") && focusedControl) {
      // Reached with Tab: the key presses the control, as usual.
      if (focusedControl === focusedWithKeyboard.current) {
        return;
      }
      // Only clicked before: the key must not press it again.
      focusedControl.blur();
    }

    // Also stops Space from scrolling the page.
    event.preventDefault();
    // A held key counts once.
    if (!event.repeat) {
      shortcut();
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
