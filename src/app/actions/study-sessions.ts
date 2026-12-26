"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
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

  const rawStudySetId = formData.get("studySetId");
  const rawMode = formData.get("mode");
  const studySetId =
    typeof rawStudySetId === "string" && /^\d{1,10}$/.test(rawStudySetId)
      ? Number(rawStudySetId)
      : Number.NaN;

  if (
    !Number.isSafeInteger(studySetId) ||
    studySetId < 1 ||
    studySetId > 2_147_483_647
  ) {
    return {
      error: "Nieprawidłowy zestaw do nauki.",
      studySetId: null,
    };
  }

  if (rawMode !== "normal" && rawMode !== "spaced_repetition") {
    return {
      error: "Nieprawidłowy tryb nauki.",
      studySetId,
    };
  }

  const ownedStudySet = await db.orm.public.StudySet
    .where({ id: studySetId, ownerId: user.id })
    .select("id")
    .first();

  if (!ownedStudySet) {
    const sharedStudySet = await db.orm.public.StudySetShare
      .where({ userId: user.id, studySetId })
      .select("permission")
      .first();

    if (!sharedStudySet) {
      return {
        error: "Nie masz dostępu do tego zestawu.",
        studySetId,
      };
    }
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
        error: "Brak presetu FSRS przypisanego do tego użytkownika.",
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
