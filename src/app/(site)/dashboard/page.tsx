import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudySetDashboard } from "@/components/dashboard/StudySetDashboard";
import type {
  DashboardStudySession,
  DashboardStudySet,
} from "@/components/dashboard/StudySetDashboard";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/prisma/db";

export default function DashboardPage() {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Suspense
          fallback={
            <p className="py-16 text-center text-sm text-slate-500">
              Ładowanie zestawów…
            </p>
          }
        >
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [ownedStudySets, sharedStudySetShares, studySessions] =
    await Promise.all([
      db.orm.public.StudySet.where({ ownerId: user.id })
        .select("id", "title", "description", "isPublic", "updatedAt")
        .include("flashcards", (flashcards) =>
          flashcards
            .select("id", "front", "back", "position")
            .orderBy((flashcard) => flashcard.position.asc()),
        )
        .orderBy((studySet) => studySet.updatedAt.desc())
        .all(),
      db.orm.public.StudySetShare.where({ userId: user.id })
        .select("studySetId", "permission", "createdAt")
        .include("studySet", (studySet) =>
          studySet
            .select("id", "ownerId", "title", "description", "isPublic")
            .include("owner", (owner) => owner.select("name"))
            .include("flashcards", (flashcards) =>
              flashcards
                .select("id", "front", "back", "position")
                .orderBy((flashcard) => flashcard.position.asc()),
            ),
        )
        .orderBy((share) => share.createdAt.desc())
        .all(),
      db.orm.public.StudySession.where({ userId: user.id })
        .select("id", "studySetId", "mode", "startedAt", "endedAt")
        .orderBy((studySession) => studySession.startedAt.desc())
        .all(),
    ]);

  const formatDate = new Intl.DateTimeFormat("pl-PL", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: user.timeZone,
  });
  const sessionsBySet = new Map<number, DashboardStudySession[]>();

  for (const session of studySessions) {
    const sessions = sessionsBySet.get(session.studySetId) ?? [];
    sessions.push({
      id: session.id,
      mode: session.mode,
      startedAt: formatDate.format(session.startedAt),
      endedAt: session.endedAt ? formatDate.format(session.endedAt) : null,
    });
    sessionsBySet.set(session.studySetId, sessions);
  }

  const ownedSets: DashboardStudySet[] = ownedStudySets.map((studySet) => ({
    id: studySet.id,
    title: studySet.title,
    description: studySet.description,
    isPublic: studySet.isPublic,
    ownership: "owned",
    sharedBy: null,
    permission: null,
    flashcards: studySet.flashcards.map((flashcard) => ({
      id: flashcard.id,
      front: flashcard.front,
      back: flashcard.back,
      position: flashcard.position,
    })),
    sessions: sessionsBySet.get(studySet.id) ?? [],
  }));

  const sharedSets: DashboardStudySet[] = sharedStudySetShares.flatMap(
    (share) => {
      const studySet = share.studySet;
      if (!studySet || studySet.ownerId === user.id) {
        return [];
      }

      return [
        {
          id: studySet.id,
          title: studySet.title,
          description: studySet.description,
          isPublic: studySet.isPublic,
          ownership: "shared",
          sharedBy: studySet.owner?.name ?? null,
          permission: share.permission,
          flashcards: studySet.flashcards.map((flashcard) => ({
            id: flashcard.id,
            front: flashcard.front,
            back: flashcard.back,
            position: flashcard.position,
          })),
          sessions: sessionsBySet.get(studySet.id) ?? [],
        },
      ];
    },
  );

  return (
    <>
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-violet-700">
          Twoja nauka
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          Zestawy do nauki
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
          Przeglądaj swoje zestawy i te udostępnione Ci przez innych
          użytkowników.
        </p>
      </div>
      <StudySetDashboard ownedSets={ownedSets} sharedSets={sharedSets} />
    </>
  );
}
