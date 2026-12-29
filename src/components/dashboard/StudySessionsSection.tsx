"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import {
  cancelStudySessionAction,
  type CancelStudySessionState,
  createStudySessionAction,
  type CreateStudySessionState,
} from "@/app/actions/study-sessions";
import { DropdownButton } from "@/components/DropdownButton";
import { CreateFsrsSessionModal } from "@/components/dashboard/CreateFsrsSessionModal";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import { Select } from "@/components/Select";
import { TabbedSection, type TabbedSectionTab } from "@/components/TabbedSection";
import { countNoun } from "@/components/dashboard/countNoun";
import type { DashboardStudySession } from "@/components/dashboard/types";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";

const initialActionState: CreateStudySessionState = {
  error: null,
  studySetId: null,
};

const initialCancelState: CancelStudySessionState = { error: null };

export function StudySessionsSection({
  studySetId,
  sessions,
  fsrsDefaults,
  menuOpen,
  onMenuOpenChange,
  onFsrsModalOpenChange,
  onPlaySession,
}: {
  studySetId: number;
  sessions: DashboardStudySession[];
  fsrsDefaults: FsrsSessionSettings;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  onFsrsModalOpenChange: (open: boolean) => void;
  onPlaySession: (sessionId: number) => void;
}) {
  const [actionState, formAction, pending] = useActionState(
    createStudySessionAction,
    initialActionState,
  );
  const [fsrsModalOpen, setFsrsModalOpen] = useState(false);
  const [fsrsFormError, setFsrsFormError] = useState<string | null>(null);
  async function createFsrsSession(
    previousState: CreateStudySessionState,
    formData: FormData,
  ) {
    const result = await createStudySessionAction(previousState, formData);
    if (result.studySetId === studySetId) {
      if (result.error === null) {
        setFsrsModalOpen(false);
        setFsrsFormError(null);
        onFsrsModalOpenChange(false);
      } else {
        setFsrsFormError(result.error);
      }
    }
    return result;
  }
  const [fsrsActionState, fsrsFormAction, fsrsPending] = useActionState(
    createFsrsSession,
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
      label: "History",
      content: (
        <StudySessionList
          sessions={endedSessions}
          emptyMessage="No ended study sessions."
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
      onSelect: () => {
        setFsrsFormError(null);
        setFsrsModalOpen(true);
        onFsrsModalOpenChange(true);
      },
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

      {fsrsActionState.studySetId === studySetId &&
        fsrsActionState.error === null && (
          <p
            role="status"
            className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            FSRS session started.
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
      {fsrsModalOpen && (
        <CreateFsrsSessionModal
          studySetId={studySetId}
          settings={fsrsDefaults}
          action={fsrsFormAction}
          pending={fsrsPending}
          error={fsrsFormError}
          onClose={() => {
            setFsrsFormError(null);
            setFsrsModalOpen(false);
            onFsrsModalOpenChange(false);
          }}
        />
      )}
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
  onPlaySession?: (sessionId: number) => void;
}) {
  if (sessions.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="max-h-72 overflow-y-auto overscroll-contain pr-1">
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
              {session.cancelledAt
                ? "Canceled"
                : session.endedAt
                  ? "Completed"
                  : "In progress"}
            </span>
            {!session.endedAt && onPlaySession && (
              <ActiveSessionActions
                sessionId={session.id}
                onPlay={() => onPlaySession(session.id)}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActiveSessionActions({
  sessionId,
  onPlay,
}: {
  sessionId: number;
  onPlay: () => void;
}) {
  const [selectedMode, setSelectedMode] = useState<"flashcards">("flashcards");
  const [cancelState, cancelAction, cancelPending] = useActionState(
    cancelStudySessionAction,
    initialCancelState,
  );
  const [showCancelConfirmation, setShowCancelConfirmation] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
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
        onClick={onPlay}
        className="cursor-pointer rounded-lg bg-violet-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
      >
        Play
      </button>
      <form action={cancelAction} className="inline-flex">
        <input type="hidden" name="sessionId" value={sessionId} />
        <button
          type="button"
          onClick={() => setShowCancelConfirmation(true)}
          disabled={cancelPending}
          className="cursor-pointer rounded-lg border border-rose-500 bg-white px-3 py-2 text-sm font-semibold text-rose-700 transition hover:border-rose-600 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:cursor-wait disabled:opacity-60"
        >
          {cancelPending ? "Canceling…" : "Cancel"}
        </button>
        {showCancelConfirmation && (
          <ConfirmationModal
            title="Cancel study session?"
            description="Are you sure you want to cancel this active study session? It will remain in history but will not count as completed."
            confirmLabel="Yes, cancel"
            cancelLabel="No, keep it"
            confirmButtonType="submit"
            isPending={cancelPending}
            error={cancelState.error}
            variant="danger"
            onCancel={() => setShowCancelConfirmation(false)}
          />
        )}
      </form>
      {cancelState.error && !showCancelConfirmation && (
        <p role="alert" className="w-full text-xs text-rose-700">
          {cancelState.error}
        </p>
      )}
    </div>
  );
}
