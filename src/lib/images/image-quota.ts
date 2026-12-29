import "server-only";

import { db } from "@/prisma/db";

const DEFAULT_QUOTA_MB = 50;

export function imageQuotaBytes() {
  const megabytes = Number(process.env["IMAGE_QUOTA_MB"]);
  return (megabytes > 0 ? megabytes : DEFAULT_QUOTA_MB) * 1024 * 1024;
}

/** Bytes used by all images in the study sets the user owns. */
export async function imageUsageBytes(
  userId: number,
  client: Pick<typeof db, "orm"> = db,
) {
  const { total } = await client.orm.public.FlashcardImage
    .where((image) =>
      image.flashcard.some((flashcard) =>
        flashcard.studySet.some((studySet) => studySet.ownerId.eq(userId)),
      ),
    )
    .aggregate((aggregate) => ({ total: aggregate.sum("byteSize") }));
  return total ?? 0;
}
