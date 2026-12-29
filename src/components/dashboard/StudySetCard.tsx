"use client";

import type { ReactNode } from "react";
import { Globe2, LockKeyhole } from "lucide-react";
import { countNoun } from "@/components/dashboard/countNoun";
import type { DashboardStudySet } from "@/components/dashboard/types";

export function StudySetCard({
  studySet,
  onSelect,
  action,
  layout = "grid",
}: {
  studySet: DashboardStudySet;
  onSelect: (studySet: DashboardStudySet) => void;
  action?: ReactNode;
  layout?: "grid" | "list";
}) {
  return (
    <article
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md ${
        layout === "list"
          ? "flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6"
          : ""
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(studySet)}
        className={`group cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${
          layout === "list" ? "min-w-0 flex-1" : "w-full"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-950 group-hover:text-violet-800">
            {studySet.title}
          </h3>
          {studySet.isPublic ? (
            <Globe2
              aria-label="Public study set"
              className="mt-1 size-4 shrink-0 text-violet-600"
            />
          ) : (
            <LockKeyhole
              aria-label="Private study set"
              className="mt-1 size-4 shrink-0 text-slate-400"
            />
          )}
        </div>
        {(studySet.ownership === "shared" ||
          studySet.ownership === "public") && (
          <p className="mt-1 text-xs font-medium text-violet-700">
            {studySet.ownership === "public" ? "Author: " : "Shared by: "}
            {studySet.creatorName || "User"}
            {studySet.ownership === "shared" &&
            studySet.permission === "read"
              ? " · read-only"
              : ""}
          </p>
        )}
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">
          {studySet.description || "No description provided."}
        </p>
      </button>
      <div
        className={`flex items-center justify-between gap-3 text-sm text-slate-500 ${
          layout === "list"
            ? "border-t border-slate-100 pt-4 sm:min-w-48 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0"
            : "mt-5 border-t border-slate-100 pt-4"
        }`}
      >
        <span>
          {studySet.flashcardCount}{" "}
          {countNoun(
            studySet.flashcardCount,
            "flashcard",
            "flashcards",
          )}
        </span>
        <span>
          {studySet.sessions.length}{" "}
          {countNoun(studySet.sessions.length, "session", "sessions")}
        </span>
        {action}
      </div>
    </article>
  );
}
