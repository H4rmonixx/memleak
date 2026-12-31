import { useEffect, useState } from "react";
import type { DashboardStudySet } from "@/components/dashboard/types";

type Copy = { studySet: DashboardStudySet; refreshKey: unknown };

/**
 * The set shown in a modal: first the copy from the list, then a new one after
 * every change, as the set does not have to be on any open page of the lists.
 * Null once the set was deleted or is no longer available to the user.
 */
export function useOpenStudySet(refreshKey: unknown) {
  const [copy, setCopy] = useState<Copy | null>(null);
  const studySetId = copy?.studySet.id;
  const isRefreshing = copy !== null && copy.refreshKey !== refreshKey;

  useEffect(() => {
    if (studySetId === undefined || !isRefreshing) {
      return;
    }

    const controller = new AbortController();

    async function refresh() {
      let studySet: DashboardStudySet | null = null;
      try {
        const response = await fetch(`/api/study-sets/${studySetId}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (response.status === 404) {
          if (!controller.signal.aborted) {
            setCopy(null);
          }
          return;
        }
        if (response.ok) {
          studySet = await response.json();
        }
      } catch {
        // The previous copy stays.
      }
      if (!controller.signal.aborted) {
        setCopy(
          (copy) =>
            copy && { studySet: studySet ?? copy.studySet, refreshKey },
        );
      }
    }

    void refresh();
    return () => controller.abort();
  }, [studySetId, isRefreshing, refreshKey]);

  return {
    openStudySet: copy?.studySet ?? null,
    isRefreshing,
    setOpenStudySet(studySet: DashboardStudySet) {
      setCopy({ studySet, refreshKey });
    },
  };
}
