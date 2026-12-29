import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StudySetEditor } from "@/components/dashboard/StudySetEditor";
import { StudySetEditorSkeleton } from "@/components/dashboard/StudySetEditorSkeleton";
import { buttonStyles } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ownedStudySetQuery } from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { formatMegabytes } from "@/lib/images/image-limits";
import { imageQuotaBytes, imageUsageBytes } from "@/lib/images/image-quota";
import { parseDatabaseId } from "@/lib/parseDatabaseId";

export default function EditStudySetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    // Horizontal padding and width match the site header.
    <main
      className="flex-1 bg-white px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.45)), url('/editor-illustration.svg')",
        backgroundPosition: "center top",
        // Long sets make the page tall, so the picture repeats, not stretches.
        backgroundRepeat: "repeat-y",
        backgroundSize: "max(100%, 1600px) auto",
      }}
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              Set editor
            </h1>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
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
          <Link
            href="/dashboard"
            className={buttonStyles({ variant: "secondary" })}
          >
            Back to dashboard
          </Link>
        </div>
        <Suspense fallback={<StudySetEditorSkeleton />}>
          <EditStudySetContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

// Cached per request, because the breadcrumbs and the editor both need the set.
const getStudySet = cache(async (rawId: string) => {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(rawId);
  if (studySetId === null) {
    notFound();
  }

  const studySet = await ownedStudySetQuery(user.id, studySetId)
    .select("id", "title", "description")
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
  return studySet;
});

async function StudySetTitle({ params }: { params: Promise<{ id: string }> }) {
  const { title } = await getStudySet((await params).id);
  return <span className="wrap-anywhere">{title}</span>;
}

async function EditStudySetContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCurrentUser();
  const studySet = await getStudySet((await params).id);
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
