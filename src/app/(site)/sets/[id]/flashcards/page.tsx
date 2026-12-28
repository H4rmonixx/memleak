import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FlashcardGame } from "@/components/study/FlashcardGame";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { db } from "@/prisma/db";

type FlashcardsPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    sessionId?: string | string[];
    mode?: string | string[];
  }>;
};

export default function FlashcardsPage({
  params,
  searchParams,
}: FlashcardsPageProps) {
  return (
    <main className="flex-1 bg-slate-50 px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Suspense
          fallback={
            <p role="status" className="text-sm text-slate-500">
              Loading flashcards…
            </p>
          }
        >
          <FlashcardsContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function FlashcardsContent({
  params,
  searchParams,
}: FlashcardsPageProps) {
  const [user, { id: rawStudySetId }, query] = await Promise.all([
    requireCurrentUser(),
    params,
    searchParams,
  ]);
  const studySetId = parseDatabaseId(rawStudySetId);
  const sessionId = parseDatabaseId(query.sessionId);

  if (
    studySetId === null ||
    sessionId === null ||
    query.mode !== "flashcards"
  ) {
    notFound();
  }

  const [hasAccess, session] = await Promise.all([
    canAccessStudySet(user.id, studySetId),
    db.orm.public.StudySession.where({
      id: sessionId,
      studySetId,
      userId: user.id,
      endedAt: null,
    })
      .select("id", "mode")
      .first(),
  ]);

  if (!hasAccess || !session) {
    notFound();
  }

  const studySet = await db.orm.public.StudySet.where({ id: studySetId })
    .select("id", "title")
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
      <div className="mb-8">
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: studySet.title },
            { label: "Flashcards" },
          ]}
        />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-violet-700">
              {session.mode === "spaced_repetition"
                ? "FSRS review session"
                : "Normal study session"}
            </p>
            <h1 className="mt-1 break-words text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              {studySet.title}
            </h1>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          >
            Exit session
          </Link>
        </div>
      </div>

      <FlashcardGame
        studySetTitle={studySet.title}
        sessionMode={session.mode}
        flashcards={studySet.flashcards}
      />
    </>
  );
}
