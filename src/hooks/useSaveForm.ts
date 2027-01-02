import { useActionState, useEffect, useRef, type RefObject } from "react";
import { actionFailure } from "@/lib/actionFailure";

type SaveState = { error: string | null; message: string | null };

/**
 * `useActionState` for a form that keeps everything in it, also selected
 * files, when the save fails because the server could not be reached or had an
 * unexpected error.
 */
export function useSaveForm<State extends SaveState>(
  formRef: RefObject<HTMLFormElement | null>,
  action: (state: Awaited<State>, formData: FormData) => Promise<State>,
  initialState: Awaited<State>,
) {
  const keepsFields = useRef(false);

  const result = useActionState(
    async (previousState: Awaited<State>, formData: FormData) => {
      keepsFields.current = false;
      try {
        return await action(previousState, formData);
      } catch (error) {
        const failure = actionFailure(error);
        keepsFields.current = true;
        return {
          ...previousState,
          ...failure,
          error: "This could not be saved. Your changes are still here, try again in a moment.",
        };
      }
    },
    initialState,
  );

  // React resets the form after every action. Stopped before the listeners of
  // the fields, which clear their own state then.
  useEffect(() => {
    const form = formRef.current;
    function handleReset(event: Event) {
      if (keepsFields.current) {
        keepsFields.current = false;
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }

    form?.addEventListener("reset", handleReset, true);
    return () => form?.removeEventListener("reset", handleReset, true);
  }, [formRef]);

  return result;
}
