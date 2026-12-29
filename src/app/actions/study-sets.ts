"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  findOwnedFlashcard,
  ownedStudySetQuery,
} from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import {
  parseFlashcardSides,
  parseStudySetDetails,
} from "@/lib/study/study-set-validation";
import { db } from "@/prisma/db";

export type CreateStudySetState = {
  error: string | null;
};

export type StudySetActionState = {
  error: string | null;
  message: string | null;
};

export async function createStudySetAction(
  _previousState: CreateStudySetState,
  formData: FormData,
): Promise<CreateStudySetState> {
  const user = await requireCurrentUser();
  const details = parseStudySetDetails(formData);
  if (details.error !== null) {
    return { error: details.error };
  }

  const studySet = await db.orm.public.StudySet.create({
    ownerId: user.id,
    ...details.value,
    isPublic: false,
  });

  revalidatePath("/dashboard");
  redirect(`/sets/${studySet.id}/edit`);
}

export async function updateStudySetAction(
  _previousState: StudySetActionState,
  formData: FormData,
): Promise<StudySetActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));
  if (studySetId === null) {
    return { error: "Invalid study set.", message: null };
  }

  const details = parseStudySetDetails(formData);
  if (details.error !== null) {
    return { error: details.error, message: null };
  }

  const updatedSet = await ownedStudySetQuery(user.id, studySetId).updateFirst(
    details.value,
  );

  if (!updatedSet) {
    return { error: "Study set not found or you do not own it.", message: null };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/sets/${studySetId}/edit`);
  return { error: null, message: "Study set details saved." };
}

export async function createFlashcardAction(
  _previousState: StudySetActionState,
  formData: FormData,
): Promise<StudySetActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));

  if (studySetId === null) {
    return { error: "Invalid study set.", message: null };
  }

  const sides = parseFlashcardSides(formData);
  if (sides.error !== null) {
    return { error: sides.error, message: null };
  }

  const studySet = await ownedStudySetQuery(user.id, studySetId)
    .select("id")
    .first();
  if (!studySet) {
    return { error: "Study set not found or you do not own it.", message: null };
  }

  const lastFlashcard = await db.orm.public.Flashcard
    .where({ studySetId })
    .select("position")
    .orderBy((flashcard) => flashcard.position.desc())
    .first();

  await db.orm.public.Flashcard.create({
    studySetId,
    ...sides.value,
    position: (lastFlashcard?.position ?? -1) + 1,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/sets/${studySetId}/edit`);
  return { error: null, message: "Flashcard added." };
}

export async function updateFlashcardAction(
  _previousState: StudySetActionState,
  formData: FormData,
): Promise<StudySetActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));
  const flashcardId = parseDatabaseId(formData.get("flashcardId"));
  const intent = formData.get("intent");

  if (studySetId === null || flashcardId === null) {
    return { error: "Invalid study set or flashcard.", message: null };
  }
  if (intent !== "save" && intent !== "delete") {
    return { error: "Invalid operation.", message: null };
  }

  const flashcard = await findOwnedFlashcard(
    user.id,
    studySetId,
    flashcardId,
  );
  if (!flashcard) {
    return {
      error: "Study set or flashcard not found, or you do not own the set.",
      message: null,
    };
  }

  if (intent === "delete") {
    const deletedFlashcard = await db.orm.public.Flashcard
      .where({ id: flashcardId, studySetId })
      .deleteFirst();
    if (!deletedFlashcard) {
      return { error: "Flashcard not found in this study set.", message: null };
    }

    revalidatePath("/dashboard");
    revalidatePath(`/sets/${studySetId}/edit`);
    return { error: null, message: "Flashcard deleted." };
  }

  const sides = parseFlashcardSides(formData);
  if (sides.error !== null) {
    return { error: sides.error, message: null };
  }

  const updatedFlashcard = await db.orm.public.Flashcard
    .where({ id: flashcardId, studySetId })
    .updateFirst(sides.value);
  if (!updatedFlashcard) {
    return { error: "Flashcard not found in this study set.", message: null };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/sets/${studySetId}/edit`);
  return { error: null, message: "Flashcard saved." };
}
