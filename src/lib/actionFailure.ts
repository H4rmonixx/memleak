import { unstable_rethrow } from "next/navigation";

/**
 * For `.catch()` of a server action called in the browser: gives an error to
 * show instead of replacing the whole page with src/app/error.tsx. Happens when
 * the database or the connection is down.
 */
export function actionFailure(error: unknown) {
  // redirect() in an action also arrives as an error.
  unstable_rethrow(error);
  return {
    error: "This did not work. Please try again in a moment.",
    message: null,
  };
}
