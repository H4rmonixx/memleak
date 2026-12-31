"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  findOwnedFlashcard,
  ownedStudySetQuery,
} from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import {
  hasImageUpload,
  saveFlashcardWithImages,
} from "@/lib/images/flashcard-images";
import { removeImages } from "@/lib/images/image-storage";
import { ImageError } from "@/lib/images/process-image";
import { studySetEditPath } from "@/lib/links";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import {
  decodeCsv,
  MAX_CSV_BYTES,
  parseContentCsv,
  skipDuplicates,
} from "@/lib/study/content-csv";
import {
  parseFlashcardContent,
  parseStudySetDetails,
} from "@/lib/study/study-set-validation";
import { db } from "@/prisma/db";

const EDITOR_ROUTE = "/(site)/edit/[set]";

export type CreateStudySetState = {
  error: string | null;
};

export type StudySetActionState = {
  error: string | null;
  message: string | null;
};

export type FlashcardFormValues = Record<
  "front" | "back" | "acceptedAnswers" | "wrongAnswers" | "explanation",
  string
>;

export type FlashcardActionState = StudySetActionState & {
  /** What the user typed, returned with an error because the form resets. */
  values?: FlashcardFormValues;
};

function flashcardError(
  error: string,
  formData: FormData,
): FlashcardActionState {
  const typed = (name: keyof FlashcardFormValues) =>
    String(formData.get(name) ?? "");

  return {
    error: hasImageUpload(formData)
      ? `${error} Select the photo again before saving.`
      : error,
    message: null,
    values: {
      front: typed("front"),
      back: typed("back"),
      acceptedAnswers: typed("acceptedAnswers"),
      wrongAnswers: typed("wrongAnswers"),
      explanation: typed("explanation"),
    },
  };
}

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
  redirect(studySetEditPath(studySet));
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
  revalidatePath(EDITOR_ROUTE, "page");
  return { error: null, message: "Saved." };
}

export async function createFlashcardAction(
  _previousState: FlashcardActionState,
  formData: FormData,
): Promise<FlashcardActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));

  if (studySetId === null) {
    return { error: "Invalid study set.", message: null };
  }

  const content = parseFlashcardContent(formData);
  if (content.error !== null) {
    return flashcardError(content.error, formData);
  }

  const studySet = await ownedStudySetQuery(user.id, studySetId)
    .select("id")
    .first();
  if (!studySet) {
    return { error: "Study set not found or you do not own it.", message: null };
  }

  try {
    await saveFlashcardWithImages(user.id, formData, async (tx) => {
      const lastFlashcard = await tx.orm.public.Flashcard
        .where({ studySetId })
        .select("position")
        .orderBy((flashcard) => flashcard.position.desc())
        .first();
      const flashcard = await tx.orm.public.Flashcard.create({
        studySetId,
        ...content.value,
        position: (lastFlashcard?.position ?? -1) + 1,
      });
      return flashcard.id;
    });
  } catch (error) {
    if (error instanceof ImageError) {
      return flashcardError(error.message, formData);
    }
    throw error;
  }

  revalidatePath("/dashboard");
  revalidatePath(EDITOR_ROUTE, "page");
  return { error: null, message: "Added." };
}

/** Adds the items from a CSV file. Skips duplicates and rows with errors. */
export async function importContentAction(
  _previousState: StudySetActionState,
  formData: FormData,
): Promise<StudySetActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));
  const file = formData.get("file");

  if (studySetId === null) {
    return { error: "Invalid study set.", message: null };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file with at least one item.", message: null };
  }
  if (file.size > MAX_CSV_BYTES) {
    return { error: "The file is larger than 1 MB.", message: null };
  }

  const studySet = await ownedStudySetQuery(user.id, studySetId)
    .select("id")
    .first();
  if (!studySet) {
    return { error: "Study set not found or you do not own it.", message: null };
  }

  const content = parseContentCsv(decodeCsv(await file.arrayBuffer()));
  if (content.error !== null) {
    return { error: content.error, message: null };
  }
  const { items, skipped } = content;
  if (items.length === 0) {
    return { error: "Every row of this file has an error.", message: null };
  }

  const { newItems, duplicateCount } = await db.transaction(async (tx) => {
    const existing = await tx.orm.public.Flashcard
      .where({ studySetId })
      .select(
        "position",
        "front",
        "back",
        "acceptedAnswers",
        "wrongAnswers",
        "explanation",
      )
      .orderBy((flashcard) => flashcard.position.asc())
      .all();
    const result = skipDuplicates(items, existing);
    const firstPosition = (existing.at(-1)?.position ?? -1) + 1;
    if (result.newItems.length > 0) {
      await tx.orm.public.Flashcard.createAll(
        result.newItems.map((item, index) => ({
          studySetId,
          ...item.content,
          position: firstPosition + index,
        })),
      );
    }
    return result;
  });
  if (newItems.length === 0) {
    return {
      error: "Every item in this file is already in the set.",
      message: null,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(EDITOR_ROUTE, "page");
  const imported = `Imported ${newItems.length} ${newItems.length === 1 ? "item" : "items"}`;
  const skippedParts = [
    duplicateCount > 0 &&
      `${duplicateCount} ${duplicateCount === 1 ? "duplicate" : "duplicates"}`,
    skipped.length > 0 &&
      `${skipped.length} ${skipped.length === 1 ? "row" : "rows"} with errors`,
  ].filter(Boolean);
  return {
    error: null,
    message:
      skippedParts.length > 0
        ? `${imported}, skipped ${skippedParts.join(" and ")}.`
        : `${imported}.`,
  };
}

/** Deletes all items of a set, with their photos and study progress. */
export async function wipeContentAction(
  studySetId: number,
): Promise<StudySetActionState> {
  const user = await requireCurrentUser();
  // Typed as a number, but the browser can send anything.
  const id = parseDatabaseId(String(studySetId));
  const studySet =
    id === null
      ? null
      : await ownedStudySetQuery(user.id, id).select("id").first();
  if (!studySet) {
    return { error: "Study set not found or you do not own it.", message: null };
  }

  const deleted = await db.transaction(async (tx) => {
    const flashcards = await tx.orm.public.Flashcard
      .where({ studySetId: studySet.id })
      .select("id")
      .include("images", (images) => images.select("fileKey"))
      .all();
    await tx.orm.public.Flashcard
      .where({ studySetId: studySet.id })
      .deleteAll();
    return flashcards;
  });
  await removeImages(
    deleted.flatMap(({ images }) => images.map(({ fileKey }) => fileKey)),
  );

  revalidatePath("/dashboard");
  revalidatePath(EDITOR_ROUTE, "page");
  return {
    error: null,
    message: `Deleted ${deleted.length} ${deleted.length === 1 ? "item" : "items"}.`,
  };
}

/**
 * Deletes a set. The database removes everything that belongs to it (items,
 * shares, pins, sessions and progress); photo files are removed here.
 */
export async function deleteStudySetAction(
  studySetId: number,
): Promise<StudySetActionState> {
  const user = await requireCurrentUser();
  // Typed as a number, but the browser can send anything.
  const id = parseDatabaseId(String(studySetId));

  const fileKeys =
    id === null
      ? null
      : await db.transaction(async (tx) => {
          const ownedSet = { id, ownerId: user.id };
          const studySet = await tx.orm.public.StudySet
            .where(ownedSet)
            .select("id")
            .forUpdate()
            .first();
          if (!studySet) {
            return null;
          }

          // Locked, so that no photo is added after its files are listed.
          await tx.orm.public.Flashcard
            .where({ studySetId: id })
            .select("id")
            .forUpdate()
            .all();
          const images = await tx.orm.public.FlashcardImage
            .where((image) =>
              image.flashcard.some((flashcard) => flashcard.studySetId.eq(id)),
            )
            .select("fileKey")
            .all();
          await tx.orm.public.StudySet.where(ownedSet).deleteFirst();
          return images.map(({ fileKey }) => fileKey);
        });
  if (fileKeys === null) {
    return { error: "Study set not found or you do not own it.", message: null };
  }
  await removeImages(fileKeys);

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function updateFlashcardAction(
  _previousState: FlashcardActionState,
  formData: FormData,
): Promise<FlashcardActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));
  const flashcardId = parseDatabaseId(formData.get("flashcardId"));
  const intent = formData.get("intent");

  if (studySetId === null || flashcardId === null) {
    return { error: "Invalid study set or item.", message: null };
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
      error: "Study set or item not found, or you do not own the set.",
      message: null,
    };
  }

  if (intent === "delete") {
    const images = await db.orm.public.FlashcardImage
      .where({ flashcardId })
      .select("fileKey")
      .all();
    const deletedFlashcard = await db.orm.public.Flashcard
      .where({ id: flashcardId, studySetId })
      .deleteFirst();
    if (!deletedFlashcard) {
      return { error: "Item not found in this study set.", message: null };
    }
    await removeImages(images.map(({ fileKey }) => fileKey));

    revalidatePath("/dashboard");
    revalidatePath(EDITOR_ROUTE, "page");
    return { error: null, message: "Deleted." };
  }

  const content = parseFlashcardContent(formData);
  if (content.error !== null) {
    return flashcardError(content.error, formData);
  }

  try {
    // Updated in place: study progress refers to the flashcard's id.
    const savedId = await saveFlashcardWithImages(
      user.id,
      formData,
      async (tx) => {
        const updatedFlashcard = await tx.orm.public.Flashcard
          .where({ id: flashcardId, studySetId })
          .updateFirst(content.value);
        return updatedFlashcard?.id ?? null;
      },
    );
    if (savedId === null) {
      return { error: "Item not found in this study set.", message: null };
    }
  } catch (error) {
    if (error instanceof ImageError) {
      return flashcardError(error.message, formData);
    }
    throw error;
  }

  revalidatePath("/dashboard");
  revalidatePath(EDITOR_ROUTE, "page");
  return { error: null, message: "Saved." };
}
