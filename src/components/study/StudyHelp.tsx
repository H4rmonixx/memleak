"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { REQUIRED_CREDIT } from "@/lib/study/normal-session";

const HELP = {
  normal: {
    steps: [
      "Each round shows the items you haven’t learned yet, in random order.",
      "Recall the answer, show it, then choose “I know it” or “Don’t know”.",
      `“I know it” adds a point and “Don’t know” takes one away. An item is learned at ${REQUIRED_CREDIT} points, shown as dots on its card.`,
      "Items you don’t know come back in the next round.",
      "You can leave at any time and continue later. The session ends when everything is learned.",
    ],
    space: "Show or hide the answer, or start a round",
    left: "Don’t know",
    right: "I know it",
    note: "The arrows work once the answer is visible.",
  },
  fsrs: {
    steps: [
      "Go through all items of the set in order.",
      "Recall the answer, show it, then move to the next item.",
      "The session stays open, so you can come back to it later.",
    ],
    space: "Show or hide the answer",
    left: "Previous item",
    right: "Next item",
    note: null,
  },
};

/** A button that explains the flashcards and their keyboard shortcuts. */
export function StudyHelp({ mode }: { mode: keyof typeof HELP }) {
  const [open, setOpen] = useState(false);
  const { steps, space, left, right, note } = HELP[mode];

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Info aria-hidden="true" className="size-4" />
        How it works
      </Button>
      {open && (
        <Modal
          title="How it works"
          description="Studying with flashcards"
          size="sm"
          onClose={() => setOpen(false)}
        >
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700 marker:font-semibold marker:text-violet-700">
            {steps.map((step) => (
              <li key={step} className="pl-1">
                {step}
              </li>
            ))}
          </ol>

          <h3 className="mt-6 border-t border-slate-200 pt-5 font-semibold text-slate-950">
            Keyboard shortcuts
          </h3>
          <dl className="mt-2 text-sm">
            <Shortcut keyLabel="Space">{space}</Shortcut>
            <Shortcut
              keyLabel={<ArrowLeft aria-label="Left arrow" className="size-4" />}
            >
              {left}
            </Shortcut>
            <Shortcut
              keyLabel={
                <ArrowRight aria-label="Right arrow" className="size-4" />
              }
            >
              {right}
            </Shortcut>
          </dl>
          {note && <p className="mt-2 text-sm text-slate-500">{note}</p>}
        </Modal>
      )}
    </>
  );
}

function Shortcut({
  keyLabel,
  children,
}: {
  keyLabel: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 py-1.5">
      <dt className="w-16 shrink-0">
        <kbd className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md border border-b-2 border-slate-300 bg-slate-50 px-2 font-sans text-xs font-semibold text-slate-700">
          {keyLabel}
        </kbd>
      </dt>
      <dd className="text-slate-700">{children}</dd>
    </div>
  );
}
