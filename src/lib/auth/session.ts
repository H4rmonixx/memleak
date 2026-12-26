import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/prisma/db";

export type CurrentUser = {
  id: number;
  name: string | null;
  timeZone: string;
  dayRolloverHour: number;
};

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_COOKIE =
  process.env["NODE_ENV"] === "production"
    ? "__Host-memleak_session"
    : "memleak_session";
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function isSessionToken(token: string) {
  return SESSION_TOKEN_PATTERN.test(token);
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
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token || !isSessionToken(token)) {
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

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token && isSessionToken(token)) {
    await db.orm.public.LoginSession
      .where({
        tokenHash: hashSessionToken(token),
        revokedAt: null,
      })
      .updateFirst({ revokedAt: new Date() });
  }

  cookieStore.delete(SESSION_COOKIE);
}
