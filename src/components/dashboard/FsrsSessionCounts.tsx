"use client";

import { useEffect, useState } from "react";
import { FsrsCounts } from "@/components/study/FsrsCounts";
import type { FsrsCounts as Counts } from "@/components/study/types";
import type { Direction } from "@/lib/study/games";

/** What is left for today in an FSRS session, in the chosen direction. */
export function FsrsSessionCounts({
  sessionId,
  direction,
  refreshKey,
}: {
  sessionId: number;
  direction: Direction;
  /** Loads the counts again when it changes. */
  refreshKey: unknown;
}) {
  const [counts, setCounts] = useState<Record<Direction, Counts> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `/api/study-sessions/${sessionId}/counts`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) {
          throw new Error(`Status ${response.status}`);
        }
        const loaded: Record<Direction, Counts> = await response.json();
        if (!controller.signal.aborted) {
          setCounts(loaded);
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
  }, [sessionId, refreshKey]);

  return (
    <div className="flex min-h-7 w-full flex-wrap items-baseline gap-x-3 text-sm font-medium">
      <span className="text-slate-500">Left for today:</span>
      {counts ? (
        <FsrsCounts counts={counts[direction]} />
      ) : (
        <span className="text-slate-500">
          {failed ? "could not be loaded" : "…"}
        </span>
      )}
    </div>
  );
}
