"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { STUDY_MODE_ICONS } from "@/components/dashboard/studyModeIcons";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { STUDY_MODES, type StudyMode } from "@/lib/study/modes";
import { REQUIRED_CREDIT } from "@/lib/study/normal-session";

const MODES: { mode: StudyMode; summary: string; points: string[] }[] = [
  {
    mode: "normal",
    summary: "Learn a whole set now, for example before a test.",
    points: [
      "You go through the items in rounds. Those you don’t know come back in the next round.",
      `A right answer adds a point and a wrong one takes one away. An item is learned at ${REQUIRED_CREDIT} points.`,
      "The session ends when everything is learned.",
    ],
  },
  {
    mode: "spaced_repetition",
    summary: "Remember for a long time, with a few minutes every day.",
    points: [
      "After each answer you say how well you knew it. FSRS then plans the next review for when you are about to forget the item.",
      "New items and reviews have daily limits, which you can raise for one day.",
      "The session has no end, and a set can have one at a time. Canceling it deletes its progress.",
    ],
  },
];

/** A button that explains the study modes before a session is started. */
export function StudyModesHelp() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="About study modes"
        title="About study modes"
        onClick={() => setOpen(true)}
        className="flex size-9 cursor-pointer items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
      >
        <Info aria-hidden="true" className="size-5" />
      </button>
      {open && (
        <Modal
          title="Study modes"
          description="The mode decides which items come back and when."
          onClose={() => setOpen(false)}
        >
          <div className="space-y-6">
            {MODES.map(({ mode, summary, points }) => {
              const Icon = STUDY_MODE_ICONS[mode];
              return (
                <section key={mode}>
                  <h3 className="flex items-center gap-2 font-semibold text-slate-950">
                    <Icon
                      aria-hidden="true"
                      className="size-5 shrink-0 text-violet-700"
                    />
                    {STUDY_MODES[mode]}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {summary}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600 marker:text-violet-700">
                    {points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <p className="mt-6 border-t border-slate-200 pt-4 text-sm leading-6 text-slate-600">
            Both modes work with every game: flashcards, multiple choice and
            typing. You choose the game each time you press Play.
          </p>
          <div className="mt-5 flex justify-end">
            <Button onClick={() => setOpen(false)}>Got it</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
