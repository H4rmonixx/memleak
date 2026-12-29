import "server-only";

import { and, or } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";

const PAGE_SIZE = 20;

export type PublicLibraryStudySet = {
  id: number;
  title: string;
  description: string | null;
  creatorName: string | null;
  flashcardCount: number;
};

export type PublicLibraryPage = {
  studySets: PublicLibraryStudySet[];
  hasMore: boolean;
};

function containsPattern(search: string) {
  return `%${search.replace(/[\\%_]/g, "\\$&")}%`;
}

/** One page of public study sets created by other users, newest first. */
export async function searchPublicStudySets(
  userId: number,
  search: string,
  offset: number,
): Promise<PublicLibraryPage> {
  const pattern = containsPattern(search);

  const studySets = await db.orm.public.StudySet
    .where((studySet) =>
      and(studySet.isPublic.eq(true), studySet.ownerId.neq(userId)),
    )
    .with(
      (studySets) =>
        search !== "" &&
        studySets.where((studySet) =>
          or(
            studySet.title.ilike(pattern),
            studySet.description.ilike(pattern),
            studySet.owner.some((owner) => owner.name.ilike(pattern)),
          ),
        ),
    )
    .select("id", "title", "description")
    .include("owner", (owner) => owner.select("name"))
    .include("flashcards", (flashcards) => flashcards.count())
    .orderBy([
      (studySet) => studySet.updatedAt.desc(),
      (studySet) => studySet.id.desc(),
    ])
    .offset(offset)
    .limit(PAGE_SIZE + 1)
    .all();

  return {
    studySets: studySets.slice(0, PAGE_SIZE).map((studySet) => ({
      id: studySet.id,
      title: studySet.title,
      description: studySet.description,
      creatorName: studySet.owner?.name ?? null,
      flashcardCount: studySet.flashcards,
    })),
    hasMore: studySets.length > PAGE_SIZE,
  };
}
