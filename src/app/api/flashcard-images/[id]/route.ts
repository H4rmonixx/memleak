import type { NextRequest } from "next/server";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { getCurrentUser } from "@/lib/auth/session";
import { readImage } from "@/lib/images/image-storage";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { db } from "@/prisma/db";

function notFound() {
  return Response.json({ error: "Image not found." }, { status: 404 });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const imageId = parseDatabaseId((await params).id);
  if (imageId === null) {
    return notFound();
  }

  const image = await db.orm.public.FlashcardImage
    .where({ id: imageId })
    .select("fileKey")
    .include("flashcard", (flashcard) => flashcard.select("studySetId"))
    .first();
  if (
    !image?.flashcard ||
    !(await canAccessStudySet(user.id, image.flashcard.studySetId))
  ) {
    return notFound();
  }

  const size =
    request.nextUrl.searchParams.get("size") === "thumb" ? "thumb" : "full";
  const file = await readImage(image.fileKey, size);
  if (!file) {
    console.error(`The file of flashcard image ${imageId} is missing.`);
    return notFound();
  }

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      // A replaced image gets a new id, so its content never changes. Vary
      // keeps the copy from being reused after signing in as someone else.
      "Cache-Control": "private, max-age=86400",
      Vary: "Cookie",
    },
  });
}
