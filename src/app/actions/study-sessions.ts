"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { db } from "@/prisma/db";

export type CreateStudySessionState = {
  error: string | null;
  studySetId: number | null;
};

export async function createStudySessionAction(
  _previousState: CreateStudySessionState,
  formData: FormData,
): Promise<CreateStudySessionState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const rawMode = formData.get("mode");
  const studySetId = parseDatabaseId(formData.get("studySetId"));
  if (studySetId === null) {
    return {
      error: "Invalid study set.",
      studySetId: null,
    };
  }

  if (rawMode !== "normal" && rawMode !== "spaced_repetition") {
    return {
      error: "Invalid study mode.",
      studySetId,
    };
  }

  const hasAccess = await canAccessStudySet(user.id, studySetId);
  if (!hasAccess) {
    return {
      error: "You don't have access to this study set.",
      studySetId,
    };
  }

  let studyPresetId: number | null = null;
  if (rawMode === "spaced_repetition") {
    const schedule = await db.orm.public.StudySetSchedule
      .where({ userId: user.id, studySetId })
      .select("presetId")
      .first();
    studyPresetId = schedule?.presetId ?? null;

    if (studyPresetId === null) {
      const defaultPreset = await db.orm.public.StudyPreset
        .where({ userId: user.id, name: "Default" })
        .select("id")
        .first();
      studyPresetId = defaultPreset?.id ?? null;
    }

    if (studyPresetId === null) {
      return {
        error: "No FSRS preset is assigned to this user.",
        studySetId,
      };
    }
  }

  await db.orm.public.StudySession.create({
    userId: user.id,
    studySetId,
    studyPresetId,
    mode: rawMode,
    timeZone: rawMode === "spaced_repetition" ? user.timeZone : null,
    dayRolloverHour:
      rawMode === "spaced_repetition" ? user.dayRolloverHour : null,
    startedAt: new Date(),
    endedAt: null,
  });

  revalidatePath("/dashboard");
  return { error: null, studySetId };
}
