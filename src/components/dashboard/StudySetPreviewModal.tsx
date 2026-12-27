"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { FlashcardPreview } from "@/components/dashboard/FlashcardPreview";
import { StudySessionsSection } from "@/components/dashboard/StudySessionsSection";
import type { DashboardStudySet } from "@/components/dashboard/types";

export function StudySetPreviewModal({
  studySet,
  onClose,
}: {
  studySet: DashboardStudySet;
  onClose: () => void;
}) {
  const [sessionMenuOpen, setSessionMenuOpen] = useState(false);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (sessionMenuOpen) {
          setSessionMenuOpen(false);
        } else {
          onClose();
        }
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose, sessionMenuOpen]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-set-modal-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-violet-100 px-4 py-4 sm:px-6">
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
          <button
            type="button"
            aria-label="Close preview"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-700"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto bg-slate-50/70 p-4 sm:p-5">
          <div className="rounded-lg border border-violet-200 p-4 shadow-sm sm:p-5">
            <StudySessionsSection
              key={studySet.id}
              studySetId={studySet.id}
              sessions={studySet.sessions}
              menuOpen={sessionMenuOpen}
              onMenuOpenChange={setSessionMenuOpen}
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
    </div>
  );
}
