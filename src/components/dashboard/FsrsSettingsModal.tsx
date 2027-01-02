"use client";

import { startTransition, type FormEvent, type ReactNode } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";

/** The form with the settings of a new or an active FSRS session. */
export function FsrsSettingsModal({
  title,
  description,
  submitLabel,
  pendingLabel,
  settings,
  action,
  pending,
  error,
  onClose,
  children,
}: {
  title: string;
  description: string;
  submitLabel: string;
  pendingLabel: string;
  settings: FsrsSessionSettings;
  action: (formData: FormData) => void;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  /** Hidden fields. */
  children: ReactNode;
}) {
  // Not the `action` of the form: React would then clear it after an error.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  }

  return (
    <Modal
      title={title}
      description={description}
      dismissible={!pending}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {children}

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
            {pending ? pendingLabel : submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
