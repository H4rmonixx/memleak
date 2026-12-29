"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";

export function CreateFsrsSessionModal({
  studySetId,
  settings,
  action,
  pending,
  error,
  onClose,
}: {
  studySetId: number;
  settings: FsrsSessionSettings;
  action: (formData: FormData) => void;
  pending: boolean;
  error: string | null;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Configure FSRS session"
      description="Values are prefilled from your default preset. Changes apply only to this session."
      dismissible={!pending}
      onClose={onClose}
    >
      <form action={action} className="space-y-4">
        <input type="hidden" name="studySetId" value={studySetId} />
        <input type="hidden" name="mode" value="spaced_repetition" />

        <InputField
          label="Desired retention"
          name="desiredRetention"
          type="number"
          min="0.01"
          max="0.99"
          step="0.01"
          required
          defaultValue={settings.desiredRetention}
        />
        <InputField
          label="Learning steps (seconds, comma-separated)"
          name="learningStepsSeconds"
          type="text"
          placeholder="60, 600"
          defaultValue={settings.learningStepsSeconds.join(", ")}
        />
        <InputField
          label="Relearning steps (seconds, comma-separated)"
          name="relearningStepsSeconds"
          type="text"
          placeholder="600"
          defaultValue={settings.relearningStepsSeconds.join(", ")}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Maximum interval (days)"
            name="maximumIntervalDays"
            type="number"
            min="1"
            max="36500"
            step="1"
            required
            defaultValue={settings.maximumIntervalDays}
          />
          <InputField
            label="New cards per day"
            name="newCardsPerDay"
            type="number"
            min="0"
            max="10000"
            step="1"
            required
            defaultValue={settings.newCardsPerDay}
          />
          <InputField
            label="Maximum reviews per day"
            name="maximumReviewsPerDay"
            type="number"
            min="0"
            max="10000"
            step="1"
            required
            defaultValue={settings.maximumReviewsPerDay}
            className="sm:col-span-2"
          />
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Starting…" : "Start FSRS session"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
