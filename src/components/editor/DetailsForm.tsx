"use client";

import { useRef, useState } from "react";
import { updateStudySetAction } from "@/app/actions/study-sets";
import { StudySetDetailsFields } from "@/components/dashboard/StudySetDetailsFields";
import type { DashboardStudySet } from "@/components/dashboard/types";
import { ActionFeedback } from "@/components/editor/ActionFeedback";
import { CARD_STYLES } from "@/components/editor/cardStyles";
import { Button } from "@/components/ui/Button";
import { useSaveForm } from "@/hooks/useSaveForm";

/** The title and description of a set. */
export function DetailsForm({
  studySet,
}: {
  studySet: Pick<DashboardStudySet, "id" | "title" | "description">;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useSaveForm(
    formRef,
    updateStudySetAction,
    { error: null, message: null },
  );
  const [unsaved, setUnsaved] = useState(false);
  const showButton = unsaved || pending;

  return (
    <form
      ref={formRef}
      action={formAction}
      aria-label="Study set details"
      className={`${CARD_STYLES} border-slate-200 p-4 sm:p-6`}
      onChange={() => setUnsaved(true)}
      // React resets the form after every action.
      onReset={() => setUnsaved(false)}
    >
      <input type="hidden" name="studySetId" value={studySet.id} />
      <div className="grid gap-x-10 gap-y-5 sm:grid-cols-[2fr_3fr]">
        <StudySetDetailsFields
          appearance="quiet"
          title={studySet.title}
          description={studySet.description}
        />
      </div>
      {(showButton || state.error || state.message) && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {showButton && (
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          )}
          {(!showButton || state.error) && <ActionFeedback state={state} />}
        </div>
      )}
    </form>
  );
}
