"use client";

import { Pencil, Share2 } from "lucide-react";
import Link from "next/link";
import { FlashcardPreview } from "@/components/dashboard/FlashcardPreview";
import { StudySessionsSection } from "@/components/dashboard/StudySessionsSection";
import type {
  DashboardStudySession,
  DashboardStudySet,
} from "@/components/dashboard/types";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { studySetEditPath } from "@/lib/links";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import type { Play } from "@/lib/study/games";

export function StudySetPreviewModal({
  studySet,
  fsrsDefaults,
  isActive,
  onClose,
  onShare,
  onPlaySession,
  zIndex,
}: {
  studySet: DashboardStudySet;
  fsrsDefaults: FsrsSessionSettings;
  isActive: boolean;
  onClose: () => void;
  onShare: () => void;
  onPlaySession: (session: DashboardStudySession, play: Play) => void;
  zIndex?: number;
}) {
  return (
    <Modal
      title={studySet.title}
      description={<StudySetSummary studySet={studySet} />}
      size="lg"
      closeLabel="Close preview"
      isActive={isActive}
      zIndex={zIndex}
      onClose={onClose}
      headerActions={
        studySet.ownership === "owned" && (
          <>
            <Button variant="accent" size="sm" onClick={onShare}>
              <Share2 aria-hidden="true" className="size-4" />
              Share
            </Button>
            <Link
              href={studySetEditPath(studySet)}
              className={buttonStyles({ variant: "accent", size: "sm" })}
            >
              <Pencil aria-hidden="true" className="size-4" />
              Edit
            </Link>
          </>
        )
      }
    >
      <div className="rounded-lg border border-violet-200 p-4 shadow-sm sm:p-5">
        <StudySessionsSection
          key={studySet.id}
          studySetId={studySet.id}
          flashcardCount={studySet.flashcardCount}
          sessions={studySet.sessions}
          fsrsDefaults={fsrsDefaults}
          onPlaySession={onPlaySession}
        />
      </div>
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <FlashcardPreview
          key={studySet.id}
          studySetId={studySet.id}
          flashcardCount={studySet.flashcardCount}
        />
      </div>
    </Modal>
  );
}

function StudySetSummary({ studySet }: { studySet: DashboardStudySet }) {
  const origin =
    studySet.ownership === "shared"
      ? `Shared by: ${studySet.sharedBy || "User"}${
          studySet.permission === "read" ? " · read-only" : ""
        }`
      : studySet.ownership === "public"
        ? `Author: ${studySet.creatorName || "User"}`
        : null;

  return (
    <p className="line-clamp-2 text-xs">
      {origin && (
        <span className="font-medium text-violet-700">
          {origin}
          {studySet.description ? " · " : ""}
        </span>
      )}
      {studySet.description}
    </p>
  );
}
