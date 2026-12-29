import "server-only";

import { formatMegabytes } from "@/lib/images/image-limits";
import { imageQuotaBytes, imageUsageBytes } from "@/lib/images/image-quota";
import { removeImages, saveImage } from "@/lib/images/image-storage";
import {
  ImageError,
  processImage,
  type ProcessedImage,
} from "@/lib/images/process-image";
import { db } from "@/prisma/db";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type FlashcardSide = "front" | "back";
type NewImage = Omit<ProcessedImage, "full" | "thumbnail"> & {
  side: FlashcardSide;
  fileKey: string;
};

const SIDE_FIELDS = [
  { side: "front", file: "frontImage", remove: "removeFrontImage" },
  { side: "back", file: "backImage", remove: "removeBackImage" },
] as const;

function uploadedFile(formData: FormData, name: string) {
  const value = formData.get(name);
  // Browsers send an empty file when nothing was selected.
  return value instanceof File && value.size > 0 ? value : null;
}

export function hasImageUpload(formData: FormData) {
  return SIDE_FIELDS.some(({ file }) => uploadedFile(formData, file) !== null);
}

/**
 * Saves a flashcard together with the image changes from its form.
 *
 * `saveFlashcard` runs in the same transaction and returns the flashcard's id,
 * or null when there is nothing to save. Files are written before the
 * transaction and replaced files are removed after it, so a failure can leave
 * a spare file behind but never a flashcard without its image.
 *
 * Throws ImageError when a photo is invalid or does not fit in the quota.
 */
export async function saveFlashcardWithImages(
  userId: number,
  formData: FormData,
  saveFlashcard: (tx: Transaction) => Promise<number | null>,
): Promise<number | null> {
  const newImages: NewImage[] = [];

  try {
    for (const { side, file: field } of SIDE_FIELDS) {
      const file = uploadedFile(formData, field);
      if (file) {
        const { full, thumbnail, ...details } = await processImage(
          Buffer.from(await file.arrayBuffer()),
        );
        const fileKey = await saveImage({ full, thumbnail });
        newImages.push({ ...details, side, fileKey });
      }
    }

    const changedSides = SIDE_FIELDS.filter(
      ({ side, remove }) =>
        formData.get(remove) === "1" ||
        newImages.some((image) => image.side === side),
    ).map(({ side }) => side);

    const { flashcardId, replacedKeys } = await db.transaction(async (tx) => {
      const flashcardId = await saveFlashcard(tx);
      const replacedKeys =
        flashcardId === null || changedSides.length === 0
          ? []
          : await replaceImages(
              tx,
              userId,
              flashcardId,
              changedSides,
              newImages,
            );
      return { flashcardId, replacedKeys };
    });

    await removeImages(
      flashcardId === null
        ? newImages.map(({ fileKey }) => fileKey)
        : replacedKeys,
    );
    return flashcardId;
  } catch (error) {
    await removeImages(newImages.map(({ fileKey }) => fileKey));
    throw error;
  }
}

/** Returns the keys of files that are no longer used. */
async function replaceImages(
  tx: Transaction,
  userId: number,
  flashcardId: number,
  sides: FlashcardSide[],
  newImages: NewImage[],
) {
  // Serializes image changes of one user, so that parallel uploads cannot
  // exceed the quota together.
  await tx.orm.public.User.where({ id: userId })
    .select("id")
    .forUpdate()
    .first();

  const replaced = await tx.orm.public.FlashcardImage
    .where((image) => image.flashcardId.eq(flashcardId))
    .where((image) => image.side.in(sides))
    .select("id", "fileKey")
    .all();
  if (replaced.length > 0) {
    await tx.orm.public.FlashcardImage
      .where((image) => image.id.in(replaced.map(({ id }) => id)))
      .deleteAll();
  }

  if (newImages.length > 0) {
    const used = await imageUsageBytes(userId, tx);
    const added = newImages.reduce((sum, { byteSize }) => sum + byteSize, 0);
    const quota = imageQuotaBytes();
    if (used + added > quota) {
      throw new ImageError(
        `Not enough space for this photo: ${formatMegabytes(used)} of ${formatMegabytes(quota)} is used and ${formatMegabytes(added)} more is needed. Remove some photos first.`,
      );
    }
    for (const image of newImages) {
      await tx.orm.public.FlashcardImage.create({ flashcardId, ...image });
    }
  }

  return replaced.map(({ fileKey }) => fileKey);
}
