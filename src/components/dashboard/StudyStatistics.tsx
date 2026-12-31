"use client";

import { useEffect, useState } from "react";
import { countNoun } from "@/components/dashboard/countNoun";
import type { StudySetStatistics } from "@/components/dashboard/types";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { GAMES } from "@/lib/study/games";

/** The user's results in a set: every game and the hardest items. */
export function StudyStatistics({
  studySetId,
  refreshKey,
}: {
  studySetId: number;
  /** Loads the results again when it changes. */
  refreshKey: unknown;
}) {
  const [statistics, setStatistics] = useState<StudySetStatistics | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/study-sets/${studySetId}/statistics`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Status ${response.status}`);
        }
        const loaded: StudySetStatistics = await response.json();
        if (!controller.signal.aborted) {
          setStatistics(loaded);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [studySetId, refreshKey, attempt]);

  if (!statistics) {
    return failed ? (
      <div className="flex flex-wrap items-center gap-3">
        <Alert variant="error">The statistics could not be loaded.</Alert>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setFailed(false);
            setAttempt((attempt) => attempt + 1);
          }}
        >
          Try again
        </Button>
      </div>
    ) : (
      <div role="status">
        <span className="sr-only">Loading statistics…</span>
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  const { games, hardItems } = statistics;
  if (games.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        No answers yet. Play a session to see how you are doing.
      </p>
    );
  }

  return (
    <div className="max-h-72 overflow-y-auto overscroll-contain pr-1">
      <ul className="space-y-3">
        {games.map(({ game, answers, correct }) => {
          const percent = Math.round((correct / answers) * 100);
          return (
            <li key={game} className="text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="font-medium text-slate-900">
                  {GAMES[game].label}
                </span>
                <span className="text-slate-600 tabular-nums">
                  {answers} {countNoun(answers, "answer", "answers")} ·{" "}
                  <span className="font-semibold text-slate-900">
                    {percent}% correct
                  </span>
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200"
              >
                <div
                  className="h-full rounded-full bg-violet-600"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {hardItems.length > 0 && (
        <>
          <h4 className="mt-5 text-sm font-semibold text-slate-900">
            Hardest items
          </h4>
          <ul className="mt-1 divide-y divide-slate-200 text-sm">
            {hardItems.map(({ id, front, back, answers, wrong }) => (
              <li
                key={id}
                className="flex items-center justify-between gap-4 py-2"
              >
                <span className="min-w-0">
                  <span className="line-clamp-1 font-medium wrap-anywhere text-slate-900">
                    {front}
                  </span>
                  <span className="line-clamp-1 wrap-anywhere text-slate-500">
                    {back}
                  </span>
                </span>
                <span className="shrink-0 text-rose-700 tabular-nums">
                  {wrong} wrong of {answers}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
