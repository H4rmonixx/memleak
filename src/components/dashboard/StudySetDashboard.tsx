"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, BookOpen, CircleCheck } from "lucide-react";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { CreateStudySetModal } from "@/components/dashboard/CreateStudySetModal";
import { PublicStudySetLibraryModal } from "@/components/dashboard/PublicStudySetLibraryModal";
import { ShareStudySetModal } from "@/components/dashboard/ShareStudySetModal";
import { StudySetPreviewModal } from "@/components/dashboard/StudySetPreviewModal";
import { StudySetCollectionTabs } from "@/components/dashboard/StudySetCollectionTabs";
import { countNoun } from "@/components/dashboard/countNoun";
import type {
  DashboardFriend,
  DashboardStudySet,
} from "@/components/dashboard/types";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";

type DashboardModal =
  | { type: "public-library" }
  | { type: "study-set-preview"; studySetId: number }
  | { type: "share-study-set"; studySetId: number };

export function StudySetDashboard({
  ownedSets,
  sharedSets,
  publicLibrarySets,
  friends,
  fsrsDefaults,
  completedSessionCount,
  activeSessionCount,
}: {
  ownedSets: DashboardStudySet[];
  sharedSets: DashboardStudySet[];
  publicLibrarySets: DashboardStudySet[];
  friends: DashboardFriend[];
  fsrsDefaults: FsrsSessionSettings;
  completedSessionCount: number;
  activeSessionCount: number;
}) {
  const router = useRouter();
  const pinnedPublicSets = publicLibrarySets.filter(
    (studySet) => studySet.isPinned,
  );
  const sets = [...ownedSets, ...sharedSets, ...publicLibrarySets];
  const [modalStack, setModalStack] = useState<DashboardModal[]>([]);
  const [createSetOpen, setCreateSetOpen] = useState(false);

  function selectStudySet(id: number) {
    setModalStack((stack) => [
      ...stack,
      { type: "study-set-preview", studySetId: id },
    ]);
  }

  function closeTopModal() {
    setModalStack((stack) => stack.slice(0, -1));
  }

  function openLibrary() {
    setModalStack((stack) => [...stack, { type: "public-library" }]);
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
          onOpenLibrary={openLibrary}
          onCreateSet={() => setCreateSetOpen(true)}
        />
      </div>

      {modalStack.map((modal, index) => {
        const isActive = index === modalStack.length - 1;
        const zIndex = 60 + (index + 1) * 10;

        if (modal.type === "public-library") {
          return (
            <PublicStudySetLibraryModal
              key={`public-library-${index}`}
              sets={publicLibrarySets}
              isActive={isActive}
              onClose={closeTopModal}
              onSelect={selectStudySet}
              zIndex={zIndex}
            />
          );
        }

        const studySet = sets.find(
          (set) => set.id === modal.studySetId,
        );
        if (!studySet) {
          return null;
        }

        if (modal.type === "study-set-preview") {
          return (
            <StudySetPreviewModal
              key={`study-set-preview-${index}`}
              studySet={studySet}
              fsrsDefaults={fsrsDefaults}
              isActive={isActive}
              onClose={closeTopModal}
              onShare={() =>
                setModalStack((stack) => [
                  ...stack,
                  { type: "share-study-set", studySetId: studySet.id },
                ])
              }
              onPlaySession={(sessionId) =>
                router.push(`/sessions/${sessionId}/flashcards`)
              }
              zIndex={zIndex}
            />
          );
        }

        return (
          <ShareStudySetModal
            key={`share-study-set-${index}`}
            studySetId={studySet.id}
            friends={friends}
            sharedUserIds={studySet.sharedWithUserIds}
            isActive={isActive}
            onClose={closeTopModal}
            zIndex={zIndex}
          />
        );
      })}
      {createSetOpen && (
        <CreateStudySetModal onClose={() => setCreateSetOpen(false)} />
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
