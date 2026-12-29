import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { searchPublicStudySets } from "@/lib/study/public-library";

const MAX_SEARCH_LENGTH = 200;
const MAX_OFFSET = 10_000;

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const search = (searchParams.get("search") ?? "").trim();
  const offset = Number(searchParams.get("offset") ?? "0");
  if (
    search.length > MAX_SEARCH_LENGTH ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > MAX_OFFSET
  ) {
    return Response.json({ error: "Invalid search." }, { status: 400 });
  }

  return Response.json(await searchPublicStudySets(user.id, search, offset));
}
