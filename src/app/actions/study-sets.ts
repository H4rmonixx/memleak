"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  findOwnedFlashcard,
  ownedStudySetQuery,
} from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { db } from "@/prisma/db";

export type CreateStudySetState = {
  error: string | null;
};

export type StudySetActionState = {
  error: string | null;
  message: string | null;
};

const MAX_SET_TITLE_LENGTH = 120;
const MAX_SET_DESCRIPTION_LENGTH = 1000;
const MAX_FLASHCARD_SIDE_LENGTH = 500;

function readFlashcardSide(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

export async function createStudySetAction(
  _previousState: CreateStudySetState,
  formData: FormData,
): Promise<CreateStudySetState> {
  const user = await requireCurrentUser();
  const titleValue = formData.get("title");
  const descriptionValue = formData.get("description");
  const title = typeof titleValue === "string" ? titleValue.trim() : "";
  const description =
    typeof descriptionValue === "string" ? descriptionValue.trim() : "";

  if (!title || title.length > MAX_SET_TITLE_LENGTH) {
    return {
      error: `Enter a title between 1 and ${MAX_SET_TITLE_LENGTH} characters.`,
    };
  }

  if (description.length > MAX_SET_DESCRIPTION_LENGTH) {
    return {
      error: `Description must be ${MAX_SET_DESCRIPTION_LENGTH} characters or fewer.`,
    };
  }

  const studySet = await db.orm.public.StudySet.create({
    ownerId: user.id,
    title,
    description: description || null,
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
  const titleValue = formData.get("title");
  const descriptionValue = formData.get("description");
  const title = typeof titleValue === "string" ? titleValue.trim() : "";
  const description =
    typeof descriptionValue === "string" ? descriptionValue.trim() : "";

  if (studySetId === null) {
    return { error: "Invalid study set.", message: null };
  }
  if (!title || title.length > MAX_SET_TITLE_LENGTH) {
    return {
      error: `Enter a title between 1 and ${MAX_SET_TITLE_LENGTH} characters.`,
      message: null,
    };
  }
  if (description.length > MAX_SET_DESCRIPTION_LENGTH) {
    return {
      error: `Description must be ${MAX_SET_DESCRIPTION_LENGTH} characters or fewer.`,
      message: null,
    };
  }

  const updatedSet = await ownedStudySetQuery(user.id, studySetId).updateFirst({
    title,
    description: description || null,
  });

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
  const front = readFlashcardSide(formData.get("front"));
  const back = readFlashcardSide(formData.get("back"));

  if (studySetId === null) {
    return { error: "Invalid study set.", message: null };
  }
  if (
    !front ||
    !back ||
    front.length > MAX_FLASHCARD_SIDE_LENGTH ||
    back.length > MAX_FLASHCARD_SIDE_LENGTH
  ) {
    return {
      error: `Enter both sides of the flashcard (up to ${MAX_FLASHCARD_SIDE_LENGTH} characters each).`,
      message: null,
    };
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
    front,
    back,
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

  const front = readFlashcardSide(formData.get("front"));
  const back = readFlashcardSide(formData.get("back"));
  if (
    !front ||
    !back ||
    front.length > MAX_FLASHCARD_SIDE_LENGTH ||
    back.length > MAX_FLASHCARD_SIDE_LENGTH
  ) {
    return {
      error: `Enter both sides of the flashcard (up to ${MAX_FLASHCARD_SIDE_LENGTH} characters each).`,
      message: null,
    };
  }

  const updatedFlashcard = await db.orm.public.Flashcard
    .where({ id: flashcardId, studySetId })
    .updateFirst({ front, back });
  if (!updatedFlashcard) {
    return { error: "Flashcard not found in this study set.", message: null };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/sets/${studySetId}/edit`);
  return { error: null, message: "Flashcard saved." };
}
