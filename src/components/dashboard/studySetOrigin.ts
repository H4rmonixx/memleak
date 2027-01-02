import type { DashboardStudySet } from "@/components/dashboard/types";

/** Tells who a set of another user comes from; null for an own set. */
export function studySetOrigin({
  ownership,
  creatorName,
  permission,
}: DashboardStudySet) {
  if (ownership === "owned") {
    return null;
  }
  const name = creatorName || "User";
  return ownership === "public"
    ? `Author: ${name}`
    : `Shared by: ${name}${permission === "read" ? " · read-only" : ""}`;
}
