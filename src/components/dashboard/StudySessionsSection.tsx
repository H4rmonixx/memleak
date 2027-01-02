"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import {
  createStudySessionAction,
  type CreateStudySessionState,
} from "@/app/actions/study-sessions";
import { DropdownButton } from "@/components/DropdownButton";
import { CreateFsrsSessionModal } from "@/components/dashboard/CreateFsrsSessionModal";
import { TabbedSection, type TabbedSectionTab } from "@/components/TabbedSection";
import { StudySessionList } from "@/components/dashboard/StudySessionList";
import { StudyStatistics } from "@/components/dashboard/StudyStatistics";
import type { DashboardStudySession } from "@/components/dashboard/types";
import { Alert } from "@/components/ui/Alert";
import { countNoun } from "@/lib/countNoun";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import type { Play } from "@/lib/study/games";
import { readLastPlay, saveLastPlay } from "@/lib/study/lastPlay";
import { STUDY_MODES } from "@/lib/study/modes";

const initialActionState: CreateStudySessionState = {
  error: null,
  studySetId: null,
};

export function StudySessionsSection({
  studySetId,
  flashcardCount,
  sessions,
  fsrsDefaults,
  onPlaySession,
}: {
  studySetId: number;
  flashcardCount: number;
  sessions: DashboardStudySession[];
  fsrsDefaults: FsrsSessionSettings;
  onPlaySession: (session: DashboardStudySession, play: Play) => void;
}) {
  // Read while rendering: the section only appears in an opened modal.
  const [lastPlay, setLastPlay] = useState(readLastPlay);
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
          flashcardCount={flashcardCount}
          emptyMessage="No active study sessions."
          lastPlay={lastPlay}
          onPlaySession={(session, play) => {
            // Sessions with only one game do not change the chosen one.
            const chosen =
              session.mode === "normal"
                ? play
                : { ...lastPlay, direction: play.direction };
            saveLastPlay(chosen);
            setLastPlay(chosen);
            onPlaySession(session, play);
          }}
        />
      ),
    },
    {
      id: "ended",
      label: "History",
      content: (
        <StudySessionList
          sessions={endedSessions}
          flashcardCount={flashcardCount}
          emptyMessage="No ended study sessions."
        />
      ),
    },
    {
      id: "statistics",
      label: "Statistics",
      content: (
        <StudyStatistics studySetId={studySetId} refreshKey={sessions} />
      ),
    },
  ];
  const sessionActionItems = [
    {
      id: "normal",
      label: STUDY_MODES.normal,
      action: formAction,
      fields: [
        { name: "studySetId", value: String(studySetId) },
        { name: "mode", value: "normal" },
      ],
    },
    {
      id: "fsrs",
      label: STUDY_MODES.spaced_repetition,
      onSelect: () => {
        setFsrsFormError(null);
        setFsrsModalOpen(true);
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
          showChevron={false}
        />
      </div>

      {actionState.error && actionState.studySetId === studySetId && (
        <Alert variant="error" className="mb-3">
          {actionState.error}
        </Alert>
      )}

      {actionState.studySetId === studySetId && actionState.error === null && (
        <Alert variant="success" className="mb-3">
          Study session started.
        </Alert>
      )}

      {fsrsActionState.studySetId === studySetId &&
        fsrsActionState.error === null && (
          <Alert variant="success" className="mb-3">
            FSRS session started.
          </Alert>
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
        lazy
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
          }}
        />
      )}
    </section>
  );
}
