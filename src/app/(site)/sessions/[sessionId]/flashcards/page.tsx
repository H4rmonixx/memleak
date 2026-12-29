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
  params: Promise<{ sessionId: string }>;
};

export default function FlashcardsPage({ params }: FlashcardsPageProps) {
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
          <FlashcardsContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function FlashcardsContent({ params }: FlashcardsPageProps) {
  const [user, { sessionId: rawSessionId }] = await Promise.all([
    requireCurrentUser(),
    params,
  ]);
  const sessionId = parseDatabaseId(rawSessionId);

  if (sessionId === null) {
    notFound();
  }

  const session = await db.orm.public.StudySession
    .where({ id: sessionId, userId: user.id, endedAt: null })
    .select("id", "studySetId", "mode")
    .include("studySet", (studySet) =>
      studySet
        .select("id", "title")
        .include("flashcards", (flashcards) =>
          flashcards
            .select("id", "front", "back", "position")
            .orderBy((flashcard) => flashcard.position.asc()),
        ),
    )
    .first();

  if (!session?.studySet) {
    notFound();
  }

  const hasAccess = await canAccessStudySet(user.id, session.studySetId);
  if (!hasAccess) {
    notFound();
  }

  const studySet = session.studySet;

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
