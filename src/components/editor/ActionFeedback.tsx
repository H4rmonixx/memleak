import { Check } from "lucide-react";
import type { StudySetActionState } from "@/app/actions/study-sets";

/** The result of a form's action, shown next to its buttons. */
export function ActionFeedback({ state }: { state: StudySetActionState }) {
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-rose-700">
        {state.error}
      </p>
    );
  }

  if (state.message) {
    return (
      <p
        role="status"
        className="inline-flex items-center gap-1.5 text-sm text-emerald-700"
      >
        <Check aria-hidden="true" className="size-4" />
        {state.message}
      </p>
    );
  }

  return null;
}
