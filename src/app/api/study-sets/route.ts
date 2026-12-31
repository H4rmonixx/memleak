import type { NextRequest } from "next/server";
import {
  STUDY_SET_COLLECTIONS,
  type StudySetCollection,
} from "@/components/dashboard/types";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStudySetPage } from "@/lib/study/study-set-collections";

const MAX_SEARCH_LENGTH = 200;
const MAX_PAGE = 100_000;

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const collection = searchParams.get("collection") as StudySetCollection;
  const search = (searchParams.get("search") ?? "").trim();
  const page = Number(searchParams.get("page") ?? "1");
  if (
    !STUDY_SET_COLLECTIONS.includes(collection) ||
    search.length > MAX_SEARCH_LENGTH ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > MAX_PAGE
  ) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  return Response.json(
    await loadStudySetPage(user, collection, { search, page }),
  );
}
