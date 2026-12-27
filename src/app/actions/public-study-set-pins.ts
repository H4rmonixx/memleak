"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/prisma/db";

export type TogglePublicStudySetPinState = {
  error: string | null;
  studySetId: number | null;
};

export async function togglePublicStudySetPinAction(
  _previousState: TogglePublicStudySetPinState,
  formData: FormData,
): Promise<TogglePublicStudySetPinState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const rawStudySetId = formData.get("studySetId");
  const studySetId =
    typeof rawStudySetId === "string" && /^\d{1,10}$/.test(rawStudySetId)
      ? Number(rawStudySetId)
      : Number.NaN;

  if (
    !Number.isSafeInteger(studySetId) ||
    studySetId < 1 ||
    studySetId > 2_147_483_647
  ) {
    return { error: "Invalid public study set.", studySetId: null };
  }

  const operation = formData.get("operation");
  if (operation !== "pin" && operation !== "unpin") {
    return { error: "Invalid operation.", studySetId };
  }

  if (operation === "pin") {
    const publicStudySet = await db.orm.public.StudySet
      .where({ id: studySetId, isPublic: true })
      .select("id", "ownerId")
      .first();

    if (!publicStudySet || publicStudySet.ownerId === user.id) {
      return {
        error: "This public study set cannot be pinned.",
        studySetId,
      };
    }

    await db.orm.public.StudySetPin
      .where({ userId: user.id, studySetId })
      .upsert({
        create: { userId: user.id, studySetId },
        update: { createdAt: new Date() },
      });
  } else {
    await db.orm.public.StudySetPin
      .where({ userId: user.id, studySetId })
      .deleteFirst();
  }

  revalidatePath("/dashboard");
  return { error: null, studySetId };
}
