"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import {
  createStudySessionAction,
  type CreateStudySessionState,
} from "@/app/actions/study-sessions";
import { DropdownButton } from "@/components/DropdownButton";
import { FsrsSettingsModal } from "@/components/dashboard/FsrsSettingsModal";
import { TabbedSection, type TabbedSectionTab } from "@/components/TabbedSection";
import { StudySessionList } from "@/components/dashboard/StudySessionList";
import { STUDY_MODE_ICONS } from "@/components/dashboard/studyModeIcons";
import { StudyModesHelp } from "@/components/dashboard/StudyModesHelp";
import { StudyStatistics } from "@/components/dashboard/StudyStatistics";
import type { DashboardStudySession } from "@/components/dashboard/types";
import { Alert } from "@/components/ui/Alert";
import { countNoun } from "@/lib/countNoun";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import type { Play } from "@/lib/study/games";
import { readLastPlay, saveLastPlay } from "@/lib/study/lastPlay";
import { STUDY_MODES } from "@/lib/study/modes";

const { normal: NormalIcon, spaced_repetition: FsrsIcon } = STUDY_MODE_ICONS;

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
  const [showFsrsNote, setShowFsrsNote] = useState(false);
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
  const hasActiveFsrs = activeSessions.some(
    (session) => session.mode === "spaced_repetition",
  );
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
            saveLastPlay(play);
            setLastPlay(play);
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
      icon: <NormalIcon className="size-4 text-violet-700" />,
      action: formAction,
      fields: [
        { name: "studySetId", value: String(studySetId) },
        { name: "mode", value: "normal" },
      ],
    },
    {
      id: "fsrs",
      label: STUDY_MODES.spaced_repetition,
      icon: <FsrsIcon className="size-4 text-violet-700" />,
      onSelect: () => {
        setFsrsFormError(null);
        setFsrsModalOpen(!hasActiveFsrs);
        setShowFsrsNote(hasActiveFsrs);
      },
    },
  ];

  return (
    <section aria-labelledby="study-sessions-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3">
          <h3
            id="study-sessions-title"
            className="text-lg font-semibold text-slate-900"
          >
            Study sessions
          </h3>
          <span className="text-sm whitespace-nowrap text-slate-500">
            {sessions.length}{" "}
            {countNoun(sessions.length, "session", "sessions")}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <StudyModesHelp />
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

      {showFsrsNote && hasActiveFsrs && (
        <Alert variant="info" className="mb-3">
          This set already has an active FSRS session. To start a new one,
          cancel it first.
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
        <FsrsSettingsModal
          title="Configure FSRS session"
          description="Values are prefilled from your default preset. Changes apply only to this session."
          submitLabel="Start FSRS session"
          pendingLabel="Starting…"
          settings={fsrsDefaults}
          action={fsrsFormAction}
          pending={fsrsPending}
          error={fsrsFormError}
          onClose={() => {
            setFsrsFormError(null);
            setFsrsModalOpen(false);
          }}
        >
          <input type="hidden" name="studySetId" value={studySetId} />
          <input type="hidden" name="mode" value="spaced_repetition" />
          <input
            type="hidden"
            name="timeZone"
            // The modal only opens in the browser.
            value={Intl.DateTimeFormat().resolvedOptions().timeZone}
          />
        </FsrsSettingsModal>
      )}
    </section>
  );
}
