import { useEffect, useRef, useState } from "react";
import { hasUnsavedChanges } from "@/lib/unsavedChanges";

/**
 * Stops leaving the page while a form inside the container has unsaved
 * changes. For links in the app it returns the blocked address, so that the
 * caller can ask with its own dialog; elsewhere the browser asks.
 *
 * The browser's Back button cannot be stopped. Next.js keeps the page's state
 * for a while, so going forward again brings the typed text back.
 */
export function useUnsavedChangesGuard() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [blockedHref, setBlockedHref] = useState<string | null>(null);

  useEffect(() => {
    function isUnsaved() {
      const forms = containerRef.current?.querySelectorAll("form") ?? [];
      return [...forms].some(hasUnsavedChanges);
    }

    // Reloading, closing the tab and links to other sites.
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (isUnsaved()) {
        event.preventDefault();
      }
    }

    // Links anywhere on the page, also in the header, before Next.js acts.
    function handleClick(event: MouseEvent) {
      const link =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (
        !link?.href ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.target === "_blank" ||
        link.hasAttribute("download") ||
        link.origin !== window.location.origin ||
        link.pathname === window.location.pathname ||
        !isUnsaved()
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setBlockedHref(link.pathname + link.search + link.hash);
    }

    // Forms outside the container, such as logging out. Their menu closes
    // when a dialog opens, so this needs an answer at once.
    function handleSubmit(event: SubmitEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target) &&
        isUnsaved() &&
        !window.confirm("You have unsaved changes. Leave without saving?")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("submit", handleSubmit, true);
    };
  }, []);

  return { containerRef, blockedHref, stay: () => setBlockedHref(null) };
}
