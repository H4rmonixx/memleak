import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Moves an address with an old title to the current one.
 *
 * Not in the response to a form: renaming a set would then reload its editor
 * and lose what was typed in the other forms.
 */
export async function redirectToCurrentPath(isCurrent: boolean, path: string) {
  if (!isCurrent && !(await headers()).has("next-action")) {
    redirect(path);
  }
}
