import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StudySetEditor } from "@/components/dashboard/StudySetEditor";
import { StudySetEditorSkeleton } from "@/components/dashboard/StudySetEditorSkeleton";
import { buttonStyles } from "@/components/ui/Button";
import { ownedStudySetQuery } from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";

export default function EditStudySetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    // Horizontal padding and width match the site header.
    <main className="flex-1 bg-white px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              Set editor
            </h1>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Dashboard", href: "/dashboard" },
                { label: "Set editor" },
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

async function EditStudySetContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCurrentUser();
  const { id: rawId } = await params;
  const studySetId = parseDatabaseId(rawId);
  if (studySetId === null) {
    notFound();
  }

  const studySet = await ownedStudySetQuery(user.id, studySetId)
    .select("id", "title", "description")
    .include("flashcards", (flashcards) =>
      flashcards
        .select("id", "front", "back", "position")
        .orderBy((flashcard) => flashcard.position.asc()),
    )
    .first();

  if (!studySet) {
    notFound();
  }

  return (
    <StudySetEditor
      studySet={{
        id: studySet.id,
        title: studySet.title,
        description: studySet.description,
        flashcards: studySet.flashcards,
      }}
    />
  );
}
