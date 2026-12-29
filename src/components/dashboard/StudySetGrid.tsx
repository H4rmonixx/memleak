import type { ReactNode } from "react";
import { StudySetCard } from "@/components/dashboard/StudySetCard";
import type { DashboardStudySet } from "@/components/dashboard/types";

export function StudySetGrid({
  sets,
  onSelect,
  renderAction,
  layout = "grid",
}: {
  sets: DashboardStudySet[];
  onSelect: (studySet: DashboardStudySet) => void;
  renderAction?: (studySet: DashboardStudySet) => ReactNode;
  layout?: "grid" | "list";
}) {
  return (
    <div
      className={
        layout === "list"
          ? "grid gap-3"
          : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      }
    >
      {sets.map((studySet) => (
        <StudySetCard
          key={studySet.id}
          studySet={studySet}
          onSelect={onSelect}
          action={renderAction?.(studySet)}
          layout={layout}
        />
      ))}
    </div>
  );
}
