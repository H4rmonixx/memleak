"use client";

import { useActionState } from "react";
import {
  updateFsrsSettingsAction,
  type UpdateFsrsSettingsState,
} from "@/app/actions/study-sessions";
import { FsrsSettingsModal } from "@/components/dashboard/FsrsSettingsModal";
import { actionFailure } from "@/lib/actionFailure";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";

/** Changes the settings of an active session, which keeps its progress. */
export function EditFsrsSessionModal({
  sessionId,
  settings,
  onSaved,
  onClose,
}: {
  sessionId: number;
  settings: FsrsSessionSettings;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (previousState: UpdateFsrsSettingsState, formData: FormData) => {
      try {
        const result = await updateFsrsSettingsAction(previousState, formData);
        if (!result.error) {
          onSaved();
        }
        return result;
      } catch (error) {
        actionFailure(error);
        return { error: "This could not be saved. Try again in a moment." };
      }
    },
    { error: null },
  );

  return (
    <FsrsSettingsModal
      title="FSRS session settings"
      description="Your progress stays. Daily limits change at once. Dates already planned stay the same: the other changes apply from the next answer to each item."
      submitLabel="Save settings"
      pendingLabel="Saving…"
      settings={settings}
      action={action}
      pending={pending}
      error={state.error}
      onClose={onClose}
    >
      <input type="hidden" name="sessionId" value={sessionId} />
    </FsrsSettingsModal>
  );
}
