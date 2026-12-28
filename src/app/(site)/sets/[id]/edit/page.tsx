import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StudySetEditor } from "@/components/dashboard/StudySetEditor";
import { ownedStudySetQuery } from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";

export default function EditStudySetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <Suspense
          fallback={
            <p role="status" className="text-sm text-slate-500">
              Loading study set…
            </p>
          }
        >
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
    <>
      <div className="mb-6">
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Edit study set" },
          ]}
        />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-violet-700">
              Study set editor
            </p>
            <h1 className="mt-1 break-words text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              {studySet.title}
            </h1>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
      <StudySetEditor
        studySet={{
          id: studySet.id,
          title: studySet.title,
          description: studySet.description,
          flashcards: studySet.flashcards,
        }}
      />
    </>
  );
}
