import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { IllustratedMain } from "@/components/IllustratedMain";
import { FlashcardGame } from "@/components/study/FlashcardGame";
import { NormalSession } from "@/components/study/NormalSession";
import { StudyHelp } from "@/components/study/StudyHelp";
import { buttonStyles } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { requireCurrentUser } from "@/lib/auth/session";
import { linkSegment, parseLinkCode, sessionPath } from "@/lib/links";
import { redirectToCurrentPath } from "@/lib/redirectToCurrentPath";
import { GAMES, isDirection, type Game } from "@/lib/study/games";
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
    .select("id", "studySetId", "mode", "endedAt")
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
  if (!isNormal && game !== "flashcards") {
    // The quizzes only work in the normal mode for now.
    redirect(flashcardsPath);
  }
  await redirectToCurrentPath(
    segment === linkSegment(title, linkCode),
    sessionPath(title, linkCode, { game, direction }),
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
        <div className="min-w-0">
          <h1 className="text-4xl font-bold tracking-tight wrap-anywhere text-slate-950 sm:text-5xl">
            {title}
          </h1>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Dashboard", href: "/dashboard" },
              {
                label: <span className="wrap-anywhere">{title}</span>,
              },
              {
                label: `${GAMES[game].label} (${isNormal ? "Normal mode" : "FSRS reviews"})`,
              },
            ]}
            className="mt-2"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <StudyHelp topic={isNormal ? game : "fsrs"} />
          <Link
            href="/dashboard"
            className={buttonStyles({ variant: "secondary" })}
          >
            <LogOut aria-hidden="true" className="size-4" />
            Exit session
          </Link>
        </div>
      </div>

      {isNormal ? (
        <NormalSession
          sessionId={session.id}
          play={{ game, direction }}
          savedState={await loadNormalSession(session, { game, direction })}
          flashcardsPath={flashcardsPath}
        />
      ) : (
        <FlashcardGame
          flashcards={await loadFlashcards(session.studySetId)}
          sessionId={session.id}
          direction={direction}
        />
      )}
    </>
  );
}

function loadFlashcards(studySetId: number) {
  return db.orm.public.Flashcard
    .where({ studySetId })
    .select("id", "front", "back", "explanation", "position")
    .include("images", (images) =>
      images.select("id", "side", "width", "height"),
    )
    .orderBy((flashcard) => flashcard.position.asc())
    .all();
}
