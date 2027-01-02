"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import {
  parseFsrsSessionSettings,
  type FsrsSessionSettings,
} from "@/lib/study/fsrs-settings";
import { isTimeZone } from "@/lib/study/fsrs/day";
import { db } from "@/prisma/db";

const INVALID_SETTINGS =
  "Invalid FSRS settings. Check each field and try again.";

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

  const session = await db.transaction(async (tx) => {
    const cancelledAt = new Date();
    const session = await tx.orm.public.StudySession
      .where({ id: sessionId, userId: user.id, endedAt: null })
      .updateFirst({ endedAt: cancelledAt, cancelledAt });
    if (session?.mode === "spaced_repetition") {
      // Only the answers stay, for the history and the statistics.
      const ofSession = { studySessionId: session.id };
      await tx.orm.public.FsrsCard.where(ofSession).deleteAll();
      await tx.orm.public.FsrsDay.where(ofSession).deleteAll();
    }
    return session;
  });

  if (!session) {
    return { error: "Active study session not found." };
  }

  revalidatePath("/dashboard");
  return { error: null };
}

export type UpdateFsrsSettingsState = { error: string | null };

/** Changes the settings of an active FSRS session and keeps its progress. */
export async function updateFsrsSettingsAction(
  _previousState: UpdateFsrsSettingsState,
  formData: FormData,
): Promise<UpdateFsrsSettingsState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const sessionId = parseDatabaseId(formData.get("sessionId"));
  if (sessionId === null) {
    return { error: "Invalid study session." };
  }
  const settings = parseFsrsSessionSettings(formData);
  if (!settings) {
    return { error: INVALID_SETTINGS };
  }

  const isSaved = await db.transaction(async (tx) => {
    const active = tx.orm.public.StudySession.where({
      id: sessionId,
      userId: user.id,
      mode: "spaced_repetition",
      endedAt: null,
    });
    const session = await active
      .select("id", "fsrsSettings")
      .forNoKeyUpdate()
      .first();
    if (!session) {
      return false;
    }
    const saved = session.fsrsSettings;
    await active.updateAll({
      fsrsSettings: {
        // The form does not have the version and the parameters.
        ...(saved !== null && typeof saved === "object" ? saved : {}),
        ...toSavedSettings(settings),
      },
    });
    return true;
  });
  if (!isSaved) {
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

  if (rawMode === "normal") {
    await db.orm.public.StudySession.create({
      userId: user.id,
      studySetId,
      mode: rawMode,
      startedAt: new Date(),
      endedAt: null,
    });
  } else {
    const settings = parseFsrsSessionSettings(formData);
    if (!settings) {
      return {
        error: INVALID_SETTINGS,
        studySetId,
      };
    }
    // Days should start at night where the user is.
    const timeZone = formData.get("timeZone");
    const isCreated = await createFsrsSession(
      user,
      studySetId,
      settings,
      isTimeZone(timeZone) ? timeZone : user.timeZone,
    );
    if (!isCreated) {
      return {
        error: "You already have an active FSRS session of this set.",
        studySetId,
      };
    }
  }

  revalidatePath("/dashboard");
  return { error: null, studySetId };
}

/** False if the user already has an active FSRS session of the set. */
function createFsrsSession(
  user: CurrentUser,
  studySetId: number,
  settings: FsrsSessionSettings,
  timeZone: string,
) {
  return db.transaction(async (tx) => {
    // One at a time for each user, so that a double click creates one session.
    await tx.orm.public.User
      .where({ id: user.id })
      .select("id")
      .forNoKeyUpdate()
      .first();

    const active = await tx.orm.public.StudySession
      .where({
        userId: user.id,
        studySetId,
        mode: "spaced_repetition",
        endedAt: null,
      })
      .select("id")
      .first();
    if (active) {
      return false;
    }

    const owned = { userId: user.id, name: "Default" };
    const preset =
      (await tx.orm.public.StudyPreset.where(owned).first()) ??
      (await tx.orm.public.StudyPreset.create(owned));

    await tx.orm.public.StudySession.create({
      userId: user.id,
      studySetId,
      studyPresetId: preset.id,
      mode: "spaced_repetition",
      fsrsSettings: {
        algorithmVersion: preset.algorithmVersion,
        fsrsParameters: preset.fsrsParameters,
        ...toSavedSettings(settings),
      },
      timeZone,
      dayRolloverHour: user.dayRolloverHour,
      startedAt: new Date(),
      endedAt: null,
    });
    return true;
  });
}

function toSavedSettings(settings: FsrsSessionSettings) {
  return {
    desiredRetention: settings.desiredRetention,
    learningStepsSeconds: [...settings.learningStepsSeconds],
    relearningStepsSeconds: [...settings.relearningStepsSeconds],
    maximumIntervalDays: settings.maximumIntervalDays,
    newCardsPerDay: settings.newCardsPerDay,
    maximumReviewsPerDay: settings.maximumReviewsPerDay,
  };
}
