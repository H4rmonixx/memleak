"use client";

import { ModalBackdrop } from "@/components/ModalBackdrop";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import { useEscapeKey } from "@/hooks/useEscapeKey";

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
  useEscapeKey(onClose, !pending);

  return (
    <ModalBackdrop
      className="z-[100]"
      onClose={pending ? undefined : onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="fsrs-session-title"
        aria-describedby="fsrs-session-description"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
      >
        <h2
          id="fsrs-session-title"
          className="text-xl font-bold tracking-tight text-slate-950"
        >
          Configure FSRS session
        </h2>
        <p
          id="fsrs-session-description"
          className="mt-1 text-sm leading-6 text-slate-600"
        >
          Values are prefilled from this set&apos;s preset. Changes apply only to
          this session.
        </p>

        <form action={action} className="mt-5 space-y-4">
          <input type="hidden" name="studySetId" value={studySetId} />
          <input
            type="hidden"
            name="mode"
            value="spaced_repetition"
          />

          <label className="block text-sm font-medium text-slate-800">
            Desired retention
            <input
              name="desiredRetention"
              type="number"
              min="0.01"
              max="0.99"
              step="0.01"
              required
              defaultValue={settings.desiredRetention}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </label>

          <label className="block text-sm font-medium text-slate-800">
            Learning steps (seconds, comma-separated)
            <input
              name="learningStepsSeconds"
              type="text"
              placeholder="60, 600"
              defaultValue={settings.learningStepsSeconds.join(", ")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </label>

          <label className="block text-sm font-medium text-slate-800">
            Relearning steps (seconds, comma-separated)
            <input
              name="relearningStepsSeconds"
              type="text"
              placeholder="600"
              defaultValue={settings.relearningStepsSeconds.join(", ")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-800">
              Maximum interval (days)
              <input
                name="maximumIntervalDays"
                type="number"
                min="1"
                max="36500"
                step="1"
                required
                defaultValue={settings.maximumIntervalDays}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              />
            </label>

            <label className="block text-sm font-medium text-slate-800">
              New cards per day
              <input
                name="newCardsPerDay"
                type="number"
                min="0"
                max="10000"
                step="1"
                required
                defaultValue={settings.newCardsPerDay}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              />
            </label>

            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">
              Maximum reviews per day
              <input
                name="maximumReviewsPerDay"
                type="number"
                min="0"
                max="10000"
                step="1"
                required
                defaultValue={settings.maximumReviewsPerDay}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              />
            </label>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="cursor-pointer rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Starting…" : "Start FSRS session"}
            </button>
          </div>
        </form>
      </section>
    </ModalBackdrop>
  );
}
