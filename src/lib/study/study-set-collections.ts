import "server-only";

import { and, or } from "@prisma/orm-postgres/orm-client";
import type {
  DashboardStudySession,
  DashboardStudySet,
  StudySetCollection,
} from "@/components/dashboard/types";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import type { CurrentUser } from "@/lib/auth/session";
import { loadPage, type Page } from "@/lib/pagination";
import { readFsrsSettings } from "@/lib/study/fsrs-settings";
import { REQUIRED_CREDIT } from "@/lib/study/normal-session";
import { db } from "@/prisma/db";

const STUDY_SETS_PER_PAGE = 6;

type User = Pick<CurrentUser, "id" | "timeZone">;

function containsPattern(search: string) {
  return `%${search.replace(/[\\%_]/g, "\\$&")}%`;
}

/** Finds the ids of one page of a collection, in the order to show them. */
function findStudySetIds(
  userId: number,
  collection: StudySetCollection,
  search: string,
  page: number,
): Promise<Page<number>> {
  const pattern = containsPattern(search);

  if (collection === "shared") {
    const shares = db.orm.public.StudySetShare.where({ userId }).with(
      (shares) =>
        search !== "" &&
        shares.where((share) =>
          share.studySet.some((studySet) =>
            or(
              studySet.title.ilike(pattern),
              studySet.description.ilike(pattern),
              studySet.owner.some((owner) => owner.name.ilike(pattern)),
            ),
          ),
        ),
    );

    return loadPage({
      page,
      pageSize: STUDY_SETS_PER_PAGE,
      count: async () =>
        (await shares.aggregate((shares) => ({ count: shares.count() }))).count,
      load: async (offset, limit) => {
        const rows = await shares
          .select("studySetId")
          .orderBy([
            (share) => share.createdAt.desc(),
            (share) => share.studySetId.desc(),
          ])
          .offset(offset)
          .limit(limit)
          .all();
        return rows.map(({ studySetId }) => studySetId);
      },
    });
  }

  const studySets = db.orm.public.StudySet
    .where((studySet) =>
      collection === "owned"
        ? studySet.ownerId.eq(userId)
        : and(studySet.isPublic.eq(true), studySet.ownerId.neq(userId)),
    )
    .with(
      (studySets) =>
        collection === "pinned" &&
        studySets.where((studySet) =>
          studySet.pins.some((pin) => pin.userId.eq(userId)),
        ),
    )
    .with(
      (studySets) =>
        search !== "" &&
        studySets.where((studySet) =>
          collection === "owned"
            ? or(
                studySet.title.ilike(pattern),
                studySet.description.ilike(pattern),
              )
            : or(
                studySet.title.ilike(pattern),
                studySet.description.ilike(pattern),
                studySet.owner.some((owner) => owner.name.ilike(pattern)),
              ),
        ),
    );

  return loadPage({
    page,
    pageSize: STUDY_SETS_PER_PAGE,
    count: async () =>
      (await studySets.aggregate((sets) => ({ count: sets.count() }))).count,
    load: async (offset, limit) => {
      const rows = await studySets
        .select("id")
        .orderBy([
          (studySet) => studySet.updatedAt.desc(),
          (studySet) => studySet.id.desc(),
        ])
        .offset(offset)
        .limit(limit)
        .all();
      return rows.map(({ id }) => id);
    },
  });
}

/** Loads the given sets, in the same order, with the user's own sessions. */
async function loadDetails(
  user: User,
  ids: number[],
): Promise<DashboardStudySet[]> {
  if (ids.length === 0) {
    return [];
  }

  const [studySets, studySessions] = await Promise.all([
    db.orm.public.StudySet
      .where((studySet) => studySet.id.in(ids))
      .select("id", "linkCode", "ownerId", "title", "description", "isPublic")
      .include("owner", (owner) => owner.select("name"))
      .include("flashcards", (flashcards) => flashcards.count())
      .include("pins", (pins) => pins.where({ userId: user.id }).count())
      .include("shares", (shares) => shares.select("userId", "permission"))
      .all(),
    db.orm.public.StudySession
      .where({ userId: user.id })
      .where((session) => session.studySetId.in(ids))
      .select(
        "id",
        "linkCode",
        "studySetId",
        "mode",
        "startedAt",
        "endedAt",
        "cancelledAt",
        "fsrsSettings",
      )
      .include("normalCards", (cards) =>
        cards.where((card) => card.credit.gte(REQUIRED_CREDIT)).count(),
      )
      .orderBy((session) => session.startedAt.desc())
      .all(),
  ]);

  const dateFormat = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: user.timeZone,
  });
  const sessionsBySet = new Map<number, DashboardStudySession[]>();
  for (const session of studySessions) {
    const sessions = sessionsBySet.get(session.studySetId) ?? [];
    sessions.push({
      id: session.id,
      linkCode: session.linkCode,
      mode: session.mode,
      startedAt: dateFormat.format(session.startedAt),
      endedAt: session.endedAt ? dateFormat.format(session.endedAt) : null,
      cancelledAt: session.cancelledAt
        ? dateFormat.format(session.cancelledAt)
        : null,
      learnedCount: session.mode === "normal" ? session.normalCards : null,
      fsrsSettings:
        session.mode === "spaced_repetition"
          ? readFsrsSettings(session.fsrsSettings)
          : null,
    });
    sessionsBySet.set(session.studySetId, sessions);
  }

  const detailsById = new Map(
    studySets.map((studySet): [number, DashboardStudySet] => {
      const isOwned = studySet.ownerId === user.id;
      const share = studySet.shares.find(({ userId }) => userId === user.id);
      const ownerName = studySet.owner?.name ?? null;

      return [
        studySet.id,
        {
          id: studySet.id,
          linkCode: studySet.linkCode,
          title: studySet.title,
          description: studySet.description,
          isPublic: studySet.isPublic,
          ownership: isOwned ? "owned" : share ? "shared" : "public",
          creatorName: isOwned ? null : ownerName,
          permission: share?.permission ?? null,
          isPinned: studySet.pins > 0,
          // Only the owner may know who else has access.
          sharedWithUserIds: isOwned
            ? studySet.shares.map(({ userId }) => userId)
            : [],
          flashcardCount: studySet.flashcards,
          sessions: sessionsBySet.get(studySet.id) ?? [],
        },
      ];
    }),
  );

  return ids.flatMap((id) => detailsById.get(id) ?? []);
}

/** One page of the user's sets, or of the public library. */
export async function loadStudySetPage(
  user: User,
  collection: StudySetCollection,
  { search = "", page = 1 }: { search?: string; page?: number } = {},
): Promise<Page<DashboardStudySet>> {
  const ids = await findStudySetIds(user.id, collection, search, page);
  const studySets = await loadDetails(user, ids.items);
  const isPublicList = collection === "pinned" || collection === "library";

  return {
    ...ids,
    // A public set that is also shared with the user is listed as public here.
    items: isPublicList
      ? studySets.map((studySet) => ({
          ...studySet,
          ownership: "public",
          permission: null,
        }))
      : studySets,
  };
}

/** One set the user has access to, or null. */
export async function loadStudySet(user: User, studySetId: number) {
  if (!(await canAccessStudySet(user.id, studySetId))) {
    return null;
  }
  const [studySet] = await loadDetails(user, [studySetId]);
  return studySet ?? null;
}
