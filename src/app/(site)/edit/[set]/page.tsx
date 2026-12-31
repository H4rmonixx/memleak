import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DeleteStudySetButton } from "@/components/dashboard/DeleteStudySetButton";
import { StudySetEditor } from "@/components/dashboard/StudySetEditor";
import { StudySetEditorSkeleton } from "@/components/dashboard/StudySetEditorSkeleton";
import { IllustratedMain } from "@/components/IllustratedMain";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireCurrentUser } from "@/lib/auth/session";
import { formatMegabytes } from "@/lib/images/image-limits";
import { imageQuotaBytes, imageUsageBytes } from "@/lib/images/image-quota";
import { linkSegment, parseLinkCode, studySetEditPath } from "@/lib/links";
import { redirectToCurrentPath } from "@/lib/redirectToCurrentPath";
import { db } from "@/prisma/db";

export default function EditStudySetPage({
  params,
}: {
  params: Promise<{ set: string }>;
}) {
  return (
    <IllustratedMain>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
        <div className="min-w-0">
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Set editor
          </h1>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Dashboard", href: "/dashboard" },
              {
                label: (
                  <Suspense fallback={<Skeleton className="h-4 w-28" />}>
                    <StudySetTitle params={params} />
                  </Suspense>
                ),
              },
              { label: "Editor" },
            ]}
            className="mt-2"
          />
        </div>
        <Suspense fallback={<Skeleton className="h-10 w-32" />}>
          <DeleteButton params={params} />
        </Suspense>
      </div>
      <Suspense fallback={<StudySetEditorSkeleton />}>
        <EditStudySetContent params={params} />
      </Suspense>
    </IllustratedMain>
  );
}

// Cached per request, because the breadcrumbs and the editor both need the set.
const getStudySet = cache(async (segment: string) => {
  const user = await requireCurrentUser();
  const linkCode = parseLinkCode(segment);
  if (linkCode === null) {
    notFound();
  }

  const studySet = await db.orm.public.StudySet
    .where({ linkCode, ownerId: user.id })
    .select("id", "linkCode", "title", "description")
    .include("flashcards", (flashcards) =>
      flashcards
        .select(
          "id",
          "front",
          "back",
          "acceptedAnswers",
          "wrongAnswers",
          "explanation",
          "position",
        )
        .include("images", (images) =>
          images.select("id", "side", "width", "height"),
        )
        .orderBy((flashcard) => flashcard.position.asc()),
    )
    .first();

  if (!studySet) {
    notFound();
  }
  await redirectToCurrentPath(
    segment === linkSegment(studySet.title, linkCode),
    studySetEditPath(studySet),
  );
  return studySet;
});

async function StudySetTitle({ params }: { params: Promise<{ set: string }> }) {
  const { title } = await getStudySet((await params).set);
  return <span className="wrap-anywhere">{title}</span>;
}

async function DeleteButton({ params }: { params: Promise<{ set: string }> }) {
  const { id, title, flashcards } = await getStudySet((await params).set);
  return (
    <DeleteStudySetButton
      studySetId={id}
      title={title}
      itemCount={flashcards.length}
    />
  );
}

async function EditStudySetContent({
  params,
}: {
  params: Promise<{ set: string }>;
}) {
  const user = await requireCurrentUser();
  const studySet = await getStudySet((await params).set);
  const imageUsage = await imageUsageBytes(user.id);

  return (
    <StudySetEditor
      imageUsage={`${formatMegabytes(imageUsage)} of ${formatMegabytes(imageQuotaBytes())}`}
      studySet={{
        id: studySet.id,
        title: studySet.title,
        description: studySet.description,
        flashcards: studySet.flashcards,
      }}
    />
  );
}
