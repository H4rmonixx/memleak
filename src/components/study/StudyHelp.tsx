"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { Game } from "@/lib/study/games";
import { REQUIRED_CREDIT } from "@/lib/study/normal-session";

type Help = {
  description: string;
  steps: string[];
  shortcuts: { keys: string[]; text: string }[];
  note?: string;
};

const ROUNDS = "Each round shows the items you haven’t learned yet, in random order.";
const POINTS = `A right answer adds a point and a wrong one takes one away. An item is learned at ${REQUIRED_CREDIT} points, shown as dots on its card.`;
const NEXT_ROUND = "Items you don’t know come back in the next round.";
const CONTINUE =
  "You can leave at any time and continue later, also with another game: the points are shared. The session ends when everything is learned.";
const START_ROUND = "or start a round";

const HELP: Record<Game | "fsrs", Help> = {
  flashcards: {
    description: "Studying with flashcards",
    steps: [
      ROUNDS,
      "Recall the answer, show it, then choose “I know it” or “Don’t know”.",
      POINTS,
      NEXT_ROUND,
      CONTINUE,
    ],
    shortcuts: [
      { keys: ["Space"], text: `Show or hide the answer, ${START_ROUND}` },
      { keys: ["ArrowLeft"], text: "Don’t know" },
      { keys: ["ArrowRight"], text: "I know it" },
    ],
    note: "The arrows work once the answer is visible.",
  },
  multiple_choice: {
    description: "Choosing the right answer",
    steps: [
      ROUNDS,
      "Choose one of up to four answers. The wrong ones come from the item’s own list and from other items in the set.",
      POINTS,
      NEXT_ROUND,
      CONTINUE,
    ],
    shortcuts: [
      { keys: ["A", "D"], text: "Choose an answer; 1–4 work too" },
      { keys: ["Enter"], text: "Next question" },
      { keys: ["Space"], text: `Next question, ${START_ROUND}` },
    ],
  },
  type_answer: {
    description: "Typing the answer",
    steps: [
      ROUNDS,
      "Type the answer and check it. Letter case and punctuation don’t matter.",
      "Small typos are forgiven: one in a word of 4–7 letters, two in a longer one. Missing accents are fine too. You always see the right spelling.",
      "Short words, numbers and answers to other items must be exact.",
      "If your answer was right in another way, choose “I was right”.",
      POINTS,
      NEXT_ROUND,
      CONTINUE,
    ],
    shortcuts: [
      { keys: ["Enter"], text: "Check the answer, then next question" },
      { keys: ["Space"], text: `Next question, ${START_ROUND}` },
    ],
  },
  fsrs: {
    description: "Studying with flashcards",
    steps: [
      "Go through all items of the set in order.",
      "Recall the answer, show it, then move to the next item.",
      "The session stays open, so you can come back to it later.",
    ],
    shortcuts: [
      { keys: ["Space"], text: "Show or hide the answer" },
      { keys: ["ArrowLeft"], text: "Previous item" },
      { keys: ["ArrowRight"], text: "Next item" },
    ],
  },
};

/** A button that explains the game and its keyboard shortcuts. */
export function StudyHelp({ topic }: { topic: Game | "fsrs" }) {
  const [open, setOpen] = useState(false);
  const { description, steps, shortcuts, note } = HELP[topic];

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Info aria-hidden="true" className="size-4" />
        How it works
      </Button>
      {open && (
        <Modal
          title="How it works"
          description={description}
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
            {shortcuts.map(({ keys, text }) => (
              <div key={text} className="flex items-center gap-4 py-1.5">
                <dt className="flex w-20 shrink-0 items-center gap-1">
                  {keys.map((name, index) => (
                    <span key={name} className="flex items-center gap-1">
                      {index > 0 && "–"}
                      <Key name={name} />
                    </span>
                  ))}
                </dt>
                <dd className="text-slate-700">{text}</dd>
              </div>
            ))}
          </dl>
          {note && <p className="mt-2 text-sm text-slate-500">{note}</p>}
        </Modal>
      )}
    </>
  );
}

function Key({ name }: { name: string }) {
  return (
    <kbd className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md border border-b-2 border-slate-300 bg-slate-50 px-2 font-sans text-xs font-semibold text-slate-700">
      {name === "ArrowLeft" ? (
        <ArrowLeft aria-label="Left arrow" className="size-4" />
      ) : name === "ArrowRight" ? (
        <ArrowRight aria-label="Right arrow" className="size-4" />
      ) : (
        name
      )}
    </kbd>
  );
}
