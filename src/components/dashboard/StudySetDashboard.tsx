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
import { useOpenStudySet } from "@/components/dashboard/useOpenStudySet";
import type { StudySetPage } from "@/components/dashboard/useStudySetPage";
import { countNoun } from "@/components/dashboard/countNoun";
import type {
  DashboardFriend,
  DashboardStudySet,
} from "@/components/dashboard/types";
import { flashcardSessionPath } from "@/lib/links";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";

type DashboardModal =
  | { type: "public-library" }
  | { type: "study-set-preview" }
  | { type: "share-study-set" };

export function StudySetDashboard({
  ownedPage,
  friends,
  fsrsDefaults,
  completedSessionCount,
  activeSessionCount,
}: {
  ownedPage: StudySetPage;
  friends: DashboardFriend[];
  fsrsDefaults: FsrsSessionSettings;
  completedSessionCount: number;
  activeSessionCount: number;
}) {
  const router = useRouter();
  // A new object each time the server renders the dashboard again, which
  // happens after every change of the sets, shares, pins or sessions.
  const refreshKey = ownedPage;
  const { openStudySet, isRefreshing, setOpenStudySet } =
    useOpenStudySet(refreshKey);
  const [modalStack, setModalStack] = useState<DashboardModal[]>([]);
  // Without its set, the preview and sharing close.
  const openModals = openStudySet
    ? modalStack
    : modalStack.filter(({ type }) => type === "public-library");
  const [createSetOpen, setCreateSetOpen] = useState(false);

  function selectStudySet(studySet: DashboardStudySet) {
    setOpenStudySet(studySet);
    setModalStack([...openModals, { type: "study-set-preview" }]);
  }

  function closeTopModal() {
    setModalStack(openModals.slice(0, -1));
  }

  function openLibrary() {
    setModalStack([...openModals, { type: "public-library" }]);
  }

  return (
    <>
      <div className="space-y-10">
        <DashboardHero />

        <div className="grid gap-4 sm:grid-cols-3">
          <DashboardStat
            icon={<BookOpen aria-hidden="true" className="size-5" />}
            label="My study sets"
            value={ownedPage.totalCount}
            noun={countNoun(ownedPage.totalCount, "set", "sets")}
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
          ownedPage={ownedPage}
          refreshKey={refreshKey}
          onSelect={selectStudySet}
          onOpenLibrary={openLibrary}
          onCreateSet={() => setCreateSetOpen(true)}
        />
      </div>

      {openModals.map((modal, index) => {
        const isActive = index === openModals.length - 1;
        const zIndex = 60 + (index + 1) * 10;

        if (modal.type === "public-library") {
          return (
            <PublicStudySetLibraryModal
              key={`public-library-${index}`}
              refreshKey={refreshKey}
              isActive={isActive}
              onClose={closeTopModal}
              onSelect={selectStudySet}
              zIndex={zIndex}
            />
          );
        }

        if (!openStudySet) {
          return null;
        }

        if (modal.type === "study-set-preview") {
          return (
            <StudySetPreviewModal
              key={`study-set-preview-${index}`}
              studySet={openStudySet}
              fsrsDefaults={fsrsDefaults}
              isActive={isActive}
              onClose={closeTopModal}
              onShare={() =>
                setModalStack((stack) => [
                  ...stack,
                  { type: "share-study-set" },
                ])
              }
              onPlaySession={({ linkCode }) =>
                router.push(flashcardSessionPath(openStudySet.title, linkCode))
              }
              zIndex={zIndex}
            />
          );
        }

        return (
          <ShareStudySetModal
            key={`share-study-set-${index}`}
            studySet={openStudySet}
            friends={friends}
            isRefreshing={isRefreshing}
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
