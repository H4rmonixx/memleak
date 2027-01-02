"use client";

import { useActionState, useState } from "react";
import {
  cancelStudySessionAction,
  type CancelStudySessionState,
} from "@/app/actions/study-sessions";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import { EditFsrsSessionModal } from "@/components/dashboard/EditFsrsSessionModal";
import { FsrsSessionCounts } from "@/components/dashboard/FsrsSessionCounts";
import type { DashboardStudySession } from "@/components/dashboard/types";
import { Select } from "@/components/Select";
import { Button } from "@/components/ui/Button";
import { EmptyNote } from "@/components/ui/EmptyNote";
import {
  DIRECTIONS,
  GAMES,
  type Direction,
  type Game,
  type Play,
} from "@/lib/study/games";
import { STUDY_MODES } from "@/lib/study/modes";

const GAME_OPTIONS = (Object.keys(GAMES) as Game[]).map((value) => ({
  value,
  label: GAMES[value].label,
}));
const DIRECTION_OPTIONS = (Object.keys(DIRECTIONS) as Direction[]).map(
  (value) => ({ value, label: DIRECTIONS[value] }),
);

/** Sessions of a set; the active ones can be played or canceled. */
export function StudySessionList({
  sessions,
  flashcardCount,
  emptyMessage,
  lastPlay,
  onPlaySession,
}: {
  sessions: DashboardStudySession[];
  flashcardCount: number;
  emptyMessage: string;
  lastPlay?: Play;
  onPlaySession?: (session: DashboardStudySession, play: Play) => void;
}) {
  if (sessions.length === 0) {
    return <EmptyNote>{emptyMessage}</EmptyNote>;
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
                {STUDY_MODES[session.mode]}
              </p>
              <p className="mt-1 text-slate-500">
                Started: {session.startedAt}
                {session.endedAt ? ` · Ended: ${session.endedAt}` : ""}
              </p>
              {!session.endedAt && session.learnedCount !== null && (
                <p className="mt-1 font-medium text-violet-700">
                  {session.learnedCount}/{flashcardCount} learned
                </p>
              )}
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
            {!session.endedAt && lastPlay && onPlaySession && (
              <ActiveSessionActions
                session={session}
                lastPlay={lastPlay}
                onPlay={(play) => onPlaySession(session, play)}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActiveSessionActions({
  session,
  lastPlay,
  onPlay,
}: {
  session: DashboardStudySession;
  lastPlay: Play;
  onPlay: (play: Play) => void;
}) {
  const sessionId = session.id;
  const [selected, setSelected] = useState<Partial<Play>>({});
  const isFsrs = session.mode === "spaced_repetition";
  const play: Play = {
    game: selected.game ?? lastPlay.game,
    direction: selected.direction ?? lastPlay.direction,
  };
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [showCancelConfirmation, setShowCancelConfirmation] = useState(false);
  const [cancelState, cancelAction, cancelPending] = useActionState(
    async (previousState: CancelStudySessionState, formData: FormData) => {
      const result = await cancelStudySessionAction(previousState, formData);
      if (!result.error) {
        setShowCancelConfirmation(false);
      }
      return result;
    },
    { error: null },
  );

  return (
    <div className="flex w-full flex-wrap items-center gap-2 pt-2">
      {isFsrs && (
        <FsrsSessionCounts
          sessionId={sessionId}
          direction={play.direction}
          refreshKey={session}
        />
      )}
      <Select
        ariaLabel={`Game for session ${sessionId}`}
        value={play.game}
        options={GAME_OPTIONS}
        onChange={(game) => setSelected((selected) => ({ ...selected, game }))}
        className="w-full sm:w-44"
      />
      <Select
        ariaLabel={`Direction for session ${sessionId}`}
        value={play.direction}
        options={DIRECTION_OPTIONS}
        onChange={(direction) =>
          setSelected((selected) => ({ ...selected, direction }))
        }
        className="w-full sm:mr-auto sm:w-48"
      />
      <Button size="sm" onClick={() => onPlay(play)}>
        Play
      </Button>
      {session.fsrsSettings && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setSettingsSaved(false);
            setShowSettings(true);
          }}
        >
          Settings
        </Button>
      )}
      <form action={cancelAction} className="inline-flex">
        <input type="hidden" name="sessionId" value={sessionId} />
        <Button
          variant="dangerOutline"
          size="sm"
          onClick={() => setShowCancelConfirmation(true)}
          disabled={cancelPending}
        >
          {cancelPending ? "Canceling…" : "Cancel"}
        </Button>
        {showCancelConfirmation && (
          <ConfirmationModal
            title="Cancel study session?"
            description={
              isFsrs
                ? "All FSRS progress of this session will be deleted: a new session starts from the beginning. This cannot be undone. Your answers stay in History and Statistics."
                : "Are you sure you want to cancel this active study session? It will remain in history but will not count as completed."
            }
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
      {showSettings && session.fsrsSettings && (
        <EditFsrsSessionModal
          sessionId={sessionId}
          settings={session.fsrsSettings}
          onSaved={() => {
            setShowSettings(false);
            setSettingsSaved(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
      {settingsSaved && (
        <p role="status" className="w-full text-xs text-emerald-700">
          Settings saved.
        </p>
      )}
      {cancelState.error && !showCancelConfirmation && (
        <p role="alert" className="w-full text-xs text-rose-700">
          {cancelState.error}
        </p>
      )}
    </div>
  );
}
