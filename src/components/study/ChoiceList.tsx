import { Check, X } from "lucide-react";
import type { AnswerFeedback } from "@/components/study/types";

const STYLES = {
  open: "cursor-pointer border-slate-300 bg-white hover:border-violet-400 hover:bg-violet-50 disabled:cursor-wait",
  right: "border-emerald-500 bg-emerald-50",
  wrong: "border-rose-400 bg-rose-50",
  other: "border-slate-200 bg-white text-slate-400",
} as const;

const BADGE_STYLES = {
  open: "bg-violet-100 text-violet-800",
  right: "bg-emerald-600 text-white",
  wrong: "bg-rose-600 text-white",
  other: "bg-slate-100 text-slate-400",
} as const;

/** Answers A–D; after choosing, the right one and the mistake are marked. */
export function ChoiceList({
  choices,
  feedback,
  disabled,
  onChoose,
}: {
  choices: string[];
  feedback: AnswerFeedback | null;
  disabled: boolean;
  onChoose: (choice: string) => void;
}) {
  function resultOf(choice: string) {
    if (!feedback) {
      return "open";
    }
    if (choice === feedback.expected) {
      return "right";
    }
    return choice === feedback.answer ? "wrong" : "other";
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2" aria-label="Answers">
      {choices.map((choice, index) => {
        const result = resultOf(choice);
        return (
          <li key={choice}>
            <button
              type="button"
              disabled={disabled || feedback !== null}
              onClick={() => onChoose(choice)}
              className={`flex h-full min-h-14 w-full items-center gap-3 rounded-xl border px-3 py-3 text-left font-medium text-slate-900 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 sm:px-4 ${STYLES[result]}`}
            >
              <span
                aria-hidden="true"
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${BADGE_STYLES[result]}`}
              >
                {result === "right" ? (
                  <Check className="size-4" />
                ) : result === "wrong" ? (
                  <X className="size-4" />
                ) : (
                  "ABCD"[index]
                )}
              </span>
              <span className="min-w-0 wrap-anywhere whitespace-pre-line">
                {choice}
              </span>
              {result === "right" && (
                <span className="sr-only"> (right answer)</span>
              )}
              {result === "wrong" && (
                <span className="sr-only"> (your answer, wrong)</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
