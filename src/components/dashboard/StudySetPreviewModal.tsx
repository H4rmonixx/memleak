"use client";

import { useState } from "react";
import { Pencil, Share2, X } from "lucide-react";
import Link from "next/link";
import { ModalBackdrop } from "@/components/ModalBackdrop";
import { FlashcardPreview } from "@/components/dashboard/FlashcardPreview";
import { StudySessionsSection } from "@/components/dashboard/StudySessionsSection";
import type { DashboardStudySet } from "@/components/dashboard/types";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import { useEscapeKey } from "@/hooks/useEscapeKey";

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
  onPlaySession: (sessionId: number) => void;
  zIndex?: number;
}) {
  const [sessionMenuOpen, setSessionMenuOpen] = useState(false);
  const [fsrsModalOpen, setFsrsModalOpen] = useState(false);

  useEscapeKey(() => {
    if (sessionMenuOpen) {
      setSessionMenuOpen(false);
    } else if (!fsrsModalOpen) {
      onClose();
    }
  }, isActive);

  return (
    <ModalBackdrop
      className="z-[80]"
      onClose={isActive ? onClose : undefined}
      zIndex={zIndex}
    >
      <section
        role="dialog"
        aria-modal={isActive}
        inert={!isActive}
        aria-labelledby="study-set-modal-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-violet-100 px-4 py-6 sm:px-6">
          <div className="min-w-0">
            <h2
              id="study-set-modal-title"
              className="break-words text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl"
            >
              {studySet.title}
            </h2>
            {(studySet.description ||
              studySet.ownership === "shared" ||
              studySet.ownership === "public") && (
              <p className="mt-1 truncate text-xs text-slate-600">
                {studySet.ownership === "shared" && (
                  <span className="font-medium text-violet-700">
                    Shared by: {studySet.sharedBy || "User"}
                    {studySet.permission === "read" ? " · read-only" : ""}
                    {studySet.description ? " · " : ""}
                  </span>
                )}
                {studySet.ownership === "public" && (
                  <span className="font-medium text-violet-700">
                    Author: {studySet.creatorName || "User"}
                    {studySet.description ? " · " : ""}
                  </span>
                )}
                {studySet.description}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {studySet.ownership === "owned" && (
              <>
                <button
                  type="button"
                  onClick={onShare}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-violet-200 px-3 py-2 text-sm font-semibold text-violet-800 transition hover:border-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
                >
                  <Share2 aria-hidden="true" className="size-4" />
                  Share
                </button>
                <Link
                  href={`/sets/${studySet.id}/edit`}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-violet-200 px-3 py-2 text-sm font-semibold text-violet-800 transition hover:border-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
                >
                  <Pencil aria-hidden="true" className="size-4" />
                  Edit
                </Link>
              </>
            )}
            <button
              type="button"
              aria-label="Close preview"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-700"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto bg-slate-50/70 p-4 sm:p-5">
          <div className="rounded-lg border border-violet-200 p-4 shadow-sm sm:p-5">
            <StudySessionsSection
              key={studySet.id}
              studySetId={studySet.id}
              sessions={studySet.sessions}
              fsrsDefaults={fsrsDefaults}
              menuOpen={sessionMenuOpen}
              onMenuOpenChange={setSessionMenuOpen}
              onFsrsModalOpenChange={setFsrsModalOpen}
              onPlaySession={onPlaySession}
            />
          </div>
          <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <FlashcardPreview
              key={`flashcards-${studySet.id}`}
              flashcards={studySet.flashcards}
            />
          </div>
        </div>
      </section>
    </ModalBackdrop>
  );
}
