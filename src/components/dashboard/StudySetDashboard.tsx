"use client";

import { useState } from "react";
import { Activity, BookOpen, CircleCheck } from "lucide-react";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { PublicStudySetLibraryModal } from "@/components/dashboard/PublicStudySetLibraryModal";
import { StudySetPreviewModal } from "@/components/dashboard/StudySetPreviewModal";
import { StudySetCollectionTabs } from "@/components/dashboard/StudySetCollectionTabs";
import { countNoun } from "@/components/dashboard/countNoun";
import type { DashboardStudySet } from "@/components/dashboard/types";

export function StudySetDashboard({
  ownedSets,
  sharedSets,
  publicLibrarySets,
  completedSessionCount,
  activeSessionCount,
}: {
  ownedSets: DashboardStudySet[];
  sharedSets: DashboardStudySet[];
  publicLibrarySets: DashboardStudySet[];
  completedSessionCount: number;
  activeSessionCount: number;
}) {
  const pinnedPublicSets = publicLibrarySets.filter(
    (studySet) => studySet.isPinned,
  );
  const sets = [...ownedSets, ...sharedSets, ...publicLibrarySets];
  const [selectedSetId, setSelectedSetId] = useState<number | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const selectedSet =
    sets.find((studySet) => studySet.id === selectedSetId) ?? null;

  function selectStudySet(id: number) {
    setSelectedSetId(id);
  }

  function closePreview() {
    setSelectedSetId(null);
  }

  function selectFromLibrary(id: number) {
    setLibraryOpen(false);
    setSelectedSetId(id);
  }

  return (
    <>
      <div className="space-y-10">
        <DashboardHero />

        <div className="grid gap-4 sm:grid-cols-3">
          <DashboardStat
            icon={<BookOpen aria-hidden="true" className="size-5" />}
            label="My study sets"
            value={ownedSets.length}
            noun={countNoun(ownedSets.length, "set", "sets")}
            color="violet"
          />
          <DashboardStat
            icon={<CircleCheck aria-hidden="true" className="size-5" />}
            label="Completed study sessions"
            value={completedSessionCount}
            noun={countNoun(
              completedSessionCount,
              "completed session",
              "completed sessions",
            )}
            color="emerald"
          />
          <DashboardStat
            icon={<Activity aria-hidden="true" className="size-5" />}
            label="Active study sessions"
            value={activeSessionCount}
            noun={countNoun(
              activeSessionCount,
              "active session",
              "active sessions",
            )}
            color="blue"
          />
        </div>

        <StudySetCollectionTabs
          ownedSets={ownedSets}
          sharedSets={sharedSets}
          pinnedPublicSets={pinnedPublicSets}
          onSelect={selectStudySet}
          onOpenLibrary={() => setLibraryOpen(true)}
        />
      </div>

      {selectedSet && (
        <StudySetPreviewModal
          key={selectedSet.id}
          studySet={selectedSet}
          onClose={closePreview}
        />
      )}
      {libraryOpen && (
        <PublicStudySetLibraryModal
          sets={publicLibrarySets}
          onClose={() => setLibraryOpen(false)}
          onSelect={selectFromLibrary}
        />
      )}
    </>
  );
}

function DashboardStat({
  icon,
  label,
  value,
  noun,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  noun: string;
  color: "violet" | "blue" | "emerald";
}) {
  const colors = {
    violet: "bg-violet-100 text-violet-700",
    blue: "bg-blue-100 text-blue-700",
    emerald: "bg-emerald-100 text-emerald-700",
  };

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div
        className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}
      >
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-0.5 text-xl font-bold text-slate-950">
          {value} <span className="text-sm font-medium text-slate-600">{noun}</span>
        </p>
      </div>
    </div>
  );
}
