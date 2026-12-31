import { Check, SpellCheck, X } from "lucide-react";
import type { AnswerFeedback } from "@/components/study/types";
import { markDifferences } from "@/lib/study/typed-answer";

const RESULTS = {
  correct: {
    title: "Correct!",
    Icon: Check,
    styles: "border-emerald-300 bg-emerald-50",
    titleStyles: "text-emerald-800",
  },
  typo: {
    title: "Almost right, check the spelling",
    Icon: SpellCheck,
    styles: "border-amber-300 bg-amber-50",
    titleStyles: "text-amber-900",
  },
  wrong: {
    title: "Not quite",
    Icon: X,
    styles: "border-rose-300 bg-rose-50",
    titleStyles: "text-rose-800",
  },
} as const;

/** The result of a typed answer, with the right spelling. */
export function TypedResult({ feedback }: { feedback: AnswerFeedback }) {
  const { verdict, answer, expected } = feedback;
  const { title, Icon, styles, titleStyles } = RESULTS[verdict];
  const isTypo = verdict === "typo";

  return (
    <div className={`mx-auto max-w-xl rounded-xl border p-4 ${styles}`}>
      <p className={`flex items-center gap-2 font-semibold ${titleStyles}`}>
        <Icon aria-hidden="true" className="size-5 shrink-0" />
        {answer === null ? "Now you know" : title}
      </p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1.5">
        {answer !== null && verdict !== "correct" && (
          <AnswerLine label="You typed" text={answer} other={isTypo ? expected : null} />
        )}
        <AnswerLine
          label="Right answer"
          text={expected}
          other={isTypo ? answer : null}
          isMain
        />
      </dl>
    </div>
  );
}

function AnswerLine({
  label,
  text,
  other,
  isMain = false,
}: {
  label: string;
  text: string;
  /** Marks the letters that differ from this text. */
  other: string | null;
  isMain?: boolean;
}) {
  return (
    <>
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd
        className={`min-w-0 whitespace-pre-line wrap-anywhere text-slate-950 ${
          isMain ? "text-lg font-semibold" : ""
        }`}
      >
        {other === null
          ? text
          : markDifferences(text, other).map(({ text, isDifferent }, index) =>
              isDifferent ? (
                <mark
                  key={index}
                  className="rounded-sm bg-amber-200 text-inherit underline decoration-2 underline-offset-4"
                >
                  {text}
                </mark>
              ) : (
                text
              ),
            )}
      </dd>
    </>
  );
}
