import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isProtectedRoute } from "@/lib/auth/protected-routes";
import {
  isValidSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session-cookie";
import { isDatabaseAvailable } from "@/lib/database/is-database-available";
import { unavailableResponse } from "@/lib/database/unavailable-response";

export async function proxy(request: NextRequest) {
  // Server actions (POST) are let through: when one fails, the open page shows
  // its own message or src/app/error.tsx.
  const isRead = request.method === "GET" || request.method === "HEAD";
  if (isRead && !(await isDatabaseAvailable())) {
    return unavailableResponse();
  }

  if (!isProtectedRoute(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!isValidSessionToken(sessionToken)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|icon$|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
