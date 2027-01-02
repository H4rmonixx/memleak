import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogOut } from "lucide-react";
import { IllustratedMain } from "@/components/IllustratedMain";
import { PageHeader } from "@/components/PageHeader";
import { FsrsSession } from "@/components/study/FsrsSession";
import { NormalSession } from "@/components/study/NormalSession";
import { StudyHelp } from "@/components/study/StudyHelp";
import { buttonStyles } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { linkSegment, parseLinkCode, sessionPath } from "@/lib/links";
import { redirectToCurrentPath } from "@/lib/redirectToCurrentPath";
import { GAMES, isDirection, type Game } from "@/lib/study/games";
import { STUDY_MODES } from "@/lib/study/modes";
import { loadFsrsSession } from "@/lib/study/fsrs-session-store";
import { loadNormalSession } from "@/lib/study/normal-session-store";
import { db } from "@/prisma/db";

export type SessionPageProps = {
  params: Promise<{ session: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** The page of a session, the same for every game. */
export function SessionPage(props: SessionPageProps & { game: Game }) {
  return (
    <IllustratedMain>
      <Suspense fallback={<SessionSkeleton />}>
        <SessionContent {...props} />
      </Suspense>
    </IllustratedMain>
  );
}

function SessionSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading session…</span>
      <Skeleton className="h-10 w-64 max-w-full sm:h-12" />
      <Skeleton className="mt-3 h-4 w-56 max-w-full" />
      <Skeleton className="mt-8 h-[min(60vh,36rem)] w-full rounded-2xl" />
    </div>
  );
}

async function SessionContent({
  params,
  searchParams,
  game,
}: SessionPageProps & { game: Game }) {
  const [user, { session: segment }, query] = await Promise.all([
    requireCurrentUser(),
    params,
    searchParams,
  ]);
  const direction = isDirection(query.direction) ? query.direction : "forward";
  const linkCode = parseLinkCode(segment);

  if (linkCode === null) {
    notFound();
  }

  const session = await db.orm.public.StudySession
    .where({ linkCode, userId: user.id, cancelledAt: null })
    .select(
      "id",
      "studySetId",
      "mode",
      "endedAt",
      "fsrsSettings",
      "timeZone",
      "dayRolloverHour",
    )
    .include("studySet", (studySet) => studySet.select("title"))
    .first();

  // A completed normal session still shows its summary.
  if (!session?.studySet || (session.endedAt && session.mode !== "normal")) {
    notFound();
  }

  const hasAccess = await canAccessStudySet(user.id, session.studySetId);
  if (!hasAccess) {
    notFound();
  }

  const { title } = session.studySet;
  const isNormal = session.mode === "normal";
  const flashcardsPath = sessionPath(title, linkCode, {
    game: "flashcards",
    direction,
  });
  await redirectToCurrentPath(
    segment === linkSegment(title, linkCode),
    sessionPath(title, linkCode, { game, direction }),
  );

  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[
          { label: <span className="wrap-anywhere">{title}</span> },
          { label: `${GAMES[game].label} (${STUDY_MODES[session.mode]})` },
        ]}
        actions={
          <div className="flex flex-wrap gap-3">
            <StudyHelp game={game} mode={session.mode} />
            <Link
              href="/dashboard"
              className={buttonStyles({ variant: "secondary" })}
            >
              <LogOut aria-hidden="true" className="size-4" />
              Exit session
            </Link>
          </div>
        }
      />

      {isNormal ? (
        <NormalSession
          sessionId={session.id}
          play={{ game, direction }}
          savedState={await loadNormalSession(session, { game, direction })}
          flashcardsPath={flashcardsPath}
        />
      ) : (
        <FsrsSession
          sessionId={session.id}
          play={{ game, direction }}
          savedState={await loadFsrsSession(session, { game, direction })}
          flashcardsPath={flashcardsPath}
        />
      )}
    </>
  );
}
