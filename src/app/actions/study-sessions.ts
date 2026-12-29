"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { parseFsrsSessionSettings } from "@/lib/study/fsrs-settings";
import { db } from "@/prisma/db";

export type CreateStudySessionState = {
  error: string | null;
  studySetId: number | null;
};

export type CancelStudySessionState = {
  error: string | null;
};

export async function cancelStudySessionAction(
  _previousState: CancelStudySessionState,
  formData: FormData,
): Promise<CancelStudySessionState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const sessionId = parseDatabaseId(formData.get("sessionId"));
  if (sessionId === null) {
    return { error: "Invalid study session." };
  }

  const cancelledAt = new Date();
  const session = await db.orm.public.StudySession
    .where({ id: sessionId, userId: user.id, endedAt: null })
    .updateFirst({ endedAt: cancelledAt, cancelledAt });

  if (!session) {
    return { error: "Active study session not found." };
  }

  revalidatePath("/dashboard");
  return { error: null };
}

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
  let fsrsSettings = null;
  if (rawMode === "spaced_repetition") {
    const preset = await db.orm.public.StudyPreset
      .where({ userId: user.id, name: "Default" })
      .select(
        "id",
        "algorithmVersion",
        "desiredRetention",
        "fsrsParameters",
        "learningStepsSeconds",
        "relearningStepsSeconds",
        "maximumIntervalDays",
        "newCardsPerDay",
        "maximumReviewsPerDay",
      )
      .first();

    if (!preset) {
      return {
        error: "No FSRS preset is assigned to this user.",
        studySetId,
      };
    }

    const settings = parseFsrsSessionSettings(formData);
    if (!settings) {
      return {
        error: "Invalid FSRS settings. Check each field and try again.",
        studySetId,
      };
    }

    studyPresetId = preset.id;
    fsrsSettings = {
      algorithmVersion: preset.algorithmVersion,
      desiredRetention: settings.desiredRetention,
      fsrsParameters: preset.fsrsParameters,
      learningStepsSeconds: [...settings.learningStepsSeconds],
      relearningStepsSeconds: [...settings.relearningStepsSeconds],
      maximumIntervalDays: settings.maximumIntervalDays,
      newCardsPerDay: settings.newCardsPerDay,
      maximumReviewsPerDay: settings.maximumReviewsPerDay,
    };
  }

  await db.orm.public.StudySession.create({
    userId: user.id,
    studySetId,
    studyPresetId,
    mode: rawMode,
    fsrsSettings,
    timeZone: rawMode === "spaced_repetition" ? user.timeZone : null,
    dayRolloverHour:
      rawMode === "spaced_repetition" ? user.dayRolloverHour : null,
    startedAt: new Date(),
    endedAt: null,
  });

  revalidatePath("/dashboard");
  return { error: null, studySetId };
}
