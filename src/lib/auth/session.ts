import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  isValidSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session-cookie";
import { db } from "@/prisma/db";

export type CurrentUser = {
  id: number;
  name: string | null;
  timeZone: string;
  dayRolloverHour: number;
};

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createLoginSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.orm.public.LoginSession.create({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  if (!isValidSessionToken(token)) {
    return null;
  }

  await io();

  const session = await db.orm.public.LoginSession
    .where({
      tokenHash: hashSessionToken(token),
      revokedAt: null,
    })
    .include("user", (user) =>
      user.select("id", "name", "timeZone", "dayRolloverHour"),
    )
    .first();

  if (
    !session ||
    !session.user ||
    session.expiresAt.getTime() <= Date.now()
  ) {
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    timeZone: session.user.timeZone,
    dayRolloverHour: session.user.dayRolloverHour,
  };
}

export async function requireCurrentUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (isValidSessionToken(token)) {
    await db.orm.public.LoginSession
      .where({
        tokenHash: hashSessionToken(token),
        revokedAt: null,
      })
      .updateFirst({ revokedAt: new Date() });
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}
