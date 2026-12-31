import { useEffect, useEffectEvent } from "react";

type EscapeLayer = () => void;

// Open layers (modals, menus, drawers) from bottom to top. Only the topmost
// one reacts to Escape, so closing a dialog never closes the one beneath it.
const layers: EscapeLayer[] = [];

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    layers.at(-1)?.();
  }
}

export function useEscapeKey(onEscape: () => void, enabled = true) {
  const handleEscape = useEffectEvent(onEscape);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const layer: EscapeLayer = () => handleEscape();
    if (layers.length === 0) {
      document.addEventListener("keydown", handleKeyDown);
    }
    layers.push(layer);

    return () => {
      layers.splice(layers.indexOf(layer), 1);
      if (layers.length === 0) {
        document.removeEventListener("keydown", handleKeyDown);
      }
    };
  }, [enabled]);
}

/** Tells whether a modal, menu or drawer is open. */
export function hasOpenLayer() {
  return layers.length > 0;
}
