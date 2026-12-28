"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import {
  createStudySessionAction,
  type CreateStudySessionState,
} from "@/app/actions/study-sessions";
import { DropdownButton } from "@/components/DropdownButton";
import { Select } from "@/components/Select";
import { TabbedSection, type TabbedSectionTab } from "@/components/TabbedSection";
import { countNoun } from "@/components/dashboard/countNoun";
import type { DashboardStudySession } from "@/components/dashboard/types";

const initialActionState: CreateStudySessionState = {
  error: null,
  studySetId: null,
};

export function StudySessionsSection({
  studySetId,
  sessions,
  menuOpen,
  onMenuOpenChange,
  onPlaySession,
}: {
  studySetId: number;
  sessions: DashboardStudySession[];
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  onPlaySession: (sessionId: number, mode: "flashcards") => void;
}) {
  const [actionState, formAction, pending] = useActionState(
    createStudySessionAction,
    initialActionState,
  );
  const activeSessions = sessions.filter((session) => !session.endedAt);
  const endedSessions = sessions.filter((session) => Boolean(session.endedAt));
  const sessionTabs: TabbedSectionTab[] = [
    {
      id: "active",
      label: "Active",
      content: (
        <StudySessionList
          sessions={activeSessions}
          emptyMessage="No active study sessions."
          onPlaySession={onPlaySession}
        />
      ),
    },
    {
      id: "ended",
      label: "Completed",
      content: (
        <StudySessionList
          sessions={endedSessions}
          emptyMessage="No completed study sessions."
        />
      ),
    },
  ];
  const sessionActionItems = [
    {
      id: "normal",
      label: "Normal mode",
      action: formAction,
      fields: [
        { name: "studySetId", value: String(studySetId) },
        { name: "mode", value: "normal" },
      ],
    },
    {
      id: "fsrs",
      label: "FSRS reviews",
      action: formAction,
      fields: [
        { name: "studySetId", value: String(studySetId) },
        { name: "mode", value: "spaced_repetition" },
      ],
    },
  ];

  return (
    <section aria-labelledby="study-sessions-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <h3
            id="study-sessions-title"
            className="text-lg font-semibold text-slate-900"
          >
            Study sessions
          </h3>
          <span className="text-sm text-slate-500">
            {sessions.length}{" "}
            {countNoun(sessions.length, "session", "sessions")}
          </span>
        </div>

        <DropdownButton
          label={<Plus className="size-5" />}
          ariaLabel="Start a new session"
          items={sessionActionItems}
          buttonClassName="size-9 justify-center rounded-md bg-violet-600 text-white transition hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          menuClassName="absolute right-0 z-10 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
          itemClassName="rounded-none px-4 py-2.5 text-slate-800 hover:bg-violet-50"
          open={menuOpen}
          onOpenChange={onMenuOpenChange}
          showChevron={false}
        />
      </div>

      {actionState.error && actionState.studySetId === studySetId && (
        <p
          role="alert"
          className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          {actionState.error}
        </p>
      )}

      {actionState.studySetId === studySetId && actionState.error === null && (
        <p
          role="status"
          className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          Study session started.
        </p>
      )}

      {pending && (
        <p role="status" className="mb-3 text-sm text-slate-500">
          Starting session…
        </p>
      )}

      <TabbedSection
        id={`study-sessions-${studySetId}`}
        ariaLabel="Filter study sessions"
        tabs={sessionTabs}
        defaultTabId="active"
        appearance="underline"
      />
    </section>
  );
}

function StudySessionList({
  sessions,
  emptyMessage,
  onPlaySession,
}: {
  sessions: DashboardStudySession[];
  emptyMessage: string;
  onPlaySession?: (sessionId: number, mode: "flashcards") => void;
}) {
  if (sessions.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {sessions.map((session) => (
        <li
          key={session.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-slate-200 px-4 py-3 text-sm"
        >
          <div>
            <p className="font-medium text-slate-900">
              {session.mode === "normal" ? "Normal mode" : "FSRS reviews"}
            </p>
            <p className="mt-1 text-slate-500">
              Started: {session.startedAt}
              {session.endedAt ? ` · Ended: ${session.endedAt}` : ""}
            </p>
          </div>
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              session.endedAt
                ? "bg-slate-100 text-slate-600"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {session.endedAt ? "Completed" : "In progress"}
          </span>
          {!session.endedAt && onPlaySession && (
            <ActiveSessionActions
              sessionId={session.id}
              onPlay={(mode) => onPlaySession(session.id, mode)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

function ActiveSessionActions({
  sessionId,
  onPlay,
}: {
  sessionId: number;
  onPlay: (mode: "flashcards") => void;
}) {
  const [selectedMode, setSelectedMode] = useState<"flashcards">("flashcards");

  return (
    <div className="flex items-center gap-2">
      <Select
        id={`session-mode-${sessionId}`}
        ariaLabel={`Study mode for session ${sessionId}`}
        value={selectedMode}
        options={[{ value: "flashcards", label: "Flashcards" }]}
        onChange={setSelectedMode}
        className="min-w-36"
      />
      <button
        type="button"
        onClick={() => onPlay(selectedMode)}
        className="rounded-lg cursor-pointer bg-violet-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
      >
        Play
      </button>
    </div>
  );
}
