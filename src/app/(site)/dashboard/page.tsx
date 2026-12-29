import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { StudySetDashboard } from "@/components/dashboard/StudySetDashboard";
import type {
  DashboardStudySession,
  DashboardStudySet,
} from "@/components/dashboard/types";
import { requireCurrentUser } from "@/lib/auth/session";
import { listFriends } from "@/lib/friends/friendships";
import { DEFAULT_FSRS_SESSION_SETTINGS } from "@/lib/study/fsrs-settings";
import { db } from "@/prisma/db";

export default function DashboardPage() {
  return (
    <main
      className="flex-1 bg-white px-5 py-8 sm:px-8 sm:py-12"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.45)), url('/dashboard-illustration.svg')",
        backgroundPosition: "center, center top",
        backgroundRepeat: "no-repeat, no-repeat",
        backgroundSize: "cover, cover",
      }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Dashboard
          </h1>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Dashboard" },
            ]}
            className="mt-2"
          />
        </div>
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}

async function DashboardContent() {
  const user = await requireCurrentUser();

  const [
    ownedStudySets,
    sharedStudySetShares,
    publicStudySets,
    studySetPins,
    studySessions,
    friends,
    defaultStudyPreset,
  ] = await Promise.all([
      db.orm.public.StudySet.where({ ownerId: user.id })
        .select("id", "title", "description", "isPublic", "updatedAt")
        .include("shares", (shares) => shares.select("userId"))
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
      db.orm.public.StudySet.where({ isPublic: true })
        .select("id", "ownerId", "title", "description", "isPublic", "updatedAt")
        .include("owner", (owner) => owner.select("name"))
        .include("flashcards", (flashcards) =>
          flashcards
            .select("id", "front", "back", "position")
            .orderBy((flashcard) => flashcard.position.asc()),
        )
        .orderBy((studySet) => studySet.updatedAt.desc())
        .all(),
      db.orm.public.StudySetPin.where({ userId: user.id })
        .select("studySetId")
        .all(),
      db.orm.public.StudySession.where({ userId: user.id })
        .select("id", "studySetId", "mode", "startedAt", "endedAt", "cancelledAt")
        .orderBy((studySession) => studySession.startedAt.desc())
        .all(),
      listFriends(user.id),
      db.orm.public.StudyPreset.where({ userId: user.id, name: "Default" })
        .select(
          "desiredRetention",
          "learningStepsSeconds",
          "relearningStepsSeconds",
          "maximumIntervalDays",
          "newCardsPerDay",
          "maximumReviewsPerDay",
        )
        .first(),
    ]);

  const formatDate = new Intl.DateTimeFormat("en-US", {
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
      cancelledAt: session.cancelledAt
        ? formatDate.format(session.cancelledAt)
        : null,
    });
    sessionsBySet.set(session.studySetId, sessions);
  }

  const completedSessionCount = studySessions.filter(
    (session) => session.endedAt !== null && session.cancelledAt === null,
  ).length;
  const activeSessionCount = studySessions.filter(
    (session) => session.endedAt === null,
  ).length;
  const fsrsDefaults = defaultStudyPreset
    ? {
        desiredRetention: defaultStudyPreset.desiredRetention,
        learningStepsSeconds: defaultStudyPreset.learningStepsSeconds,
        relearningStepsSeconds: defaultStudyPreset.relearningStepsSeconds,
        maximumIntervalDays: defaultStudyPreset.maximumIntervalDays,
        newCardsPerDay: defaultStudyPreset.newCardsPerDay,
        maximumReviewsPerDay: defaultStudyPreset.maximumReviewsPerDay,
      }
    : DEFAULT_FSRS_SESSION_SETTINGS;

  const ownedSets: DashboardStudySet[] = ownedStudySets.map((studySet) => ({
    id: studySet.id,
    title: studySet.title,
    description: studySet.description,
    isPublic: studySet.isPublic,
    ownership: "owned",
    sharedBy: null,
    creatorName: null,
    permission: null,
    isPinned: false,
    sharedWithUserIds: studySet.shares.map((share) => share.userId),
    flashcards: studySet.flashcards,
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
          creatorName: studySet.owner?.name ?? null,
          permission: share.permission,
          isPinned: false,
          sharedWithUserIds: [],
          flashcards: studySet.flashcards,
          sessions: sessionsBySet.get(studySet.id) ?? [],
        },
      ];
    },
  );

  const pinnedStudySetIds = new Set(
    studySetPins.map((studySetPin) => studySetPin.studySetId),
  );
  const publicLibrarySets: DashboardStudySet[] = publicStudySets
    .filter((studySet) => studySet.ownerId !== user.id)
    .map((studySet) => ({
      id: studySet.id,
      title: studySet.title,
      description: studySet.description,
      isPublic: true,
      ownership: "public",
      sharedBy: null,
      creatorName: studySet.owner?.name ?? null,
      permission: null,
      isPinned: pinnedStudySetIds.has(studySet.id),
      sharedWithUserIds: [],
      flashcards: studySet.flashcards,
      sessions: sessionsBySet.get(studySet.id) ?? [],
    }));

  return (
    <StudySetDashboard
      ownedSets={ownedSets}
      sharedSets={sharedSets}
      publicLibrarySets={publicLibrarySets}
      friends={friends}
      fsrsDefaults={fsrsDefaults}
      completedSessionCount={completedSessionCount}
      activeSessionCount={activeSessionCount}
    />
  );
}
