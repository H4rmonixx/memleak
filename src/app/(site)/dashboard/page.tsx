import { Suspense } from "react";
import { and } from "@prisma/orm-postgres/orm-client";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { StudySetDashboard } from "@/components/dashboard/StudySetDashboard";
import { IllustratedMain } from "@/components/IllustratedMain";
import { requireCurrentUser } from "@/lib/auth/session";
import { listFriends } from "@/lib/friends/friendships";
import { DEFAULT_FSRS_SESSION_SETTINGS } from "@/lib/study/fsrs-settings";
import { loadStudySetPage } from "@/lib/study/study-set-collections";
import { db } from "@/prisma/db";

export default function DashboardPage() {
  return (
    <IllustratedMain picture="dashboard">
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
    </IllustratedMain>
  );
}

async function DashboardContent() {
  const user = await requireCurrentUser();
  const sessions = db.orm.public.StudySession.where({ userId: user.id });

  // Only the first page of the tab open at the start; the browser asks for
  // other pages and tabs when they are opened.
  const [
    ownedPage,
    completedSessions,
    activeSessions,
    friends,
    defaultStudyPreset,
  ] = await Promise.all([
    loadStudySetPage(user, "owned"),
    sessions
      .where((session) =>
        and(session.endedAt.isNotNull(), session.cancelledAt.isNull()),
      )
      .aggregate((sessions) => ({ count: sessions.count() })),
    sessions
      .where({ endedAt: null })
      .aggregate((sessions) => ({ count: sessions.count() })),
    listFriends(user.id),
    db.orm.public.StudyPreset
      .where({ userId: user.id, name: "Default" })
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

  return (
    <StudySetDashboard
      ownedPage={ownedPage}
      friends={friends}
      fsrsDefaults={fsrsDefaults}
      completedSessionCount={completedSessions.count}
      activeSessionCount={activeSessions.count}
    />
  );
}
