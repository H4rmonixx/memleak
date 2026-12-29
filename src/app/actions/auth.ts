"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { loginAttemptStore } from "@/lib/auth/login-attempt-store";
import {
  clearLoginAttempts,
  clientAddress,
  registerLoginAttempt,
} from "@/lib/auth/login-rate-limit";
import { verifyPassword } from "@/lib/auth/password";
import { createLoginSession, revokeCurrentSession } from "@/lib/auth/session";
import { db } from "@/prisma/db";

const INVALID_CREDENTIALS = "Nieprawidłowy adres e-mail lub hasło.";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_BYTES = 254;
const MAX_PASSWORD_BYTES = 1024;

export type LoginActionState = {
  error: string | null;
};

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");
  const rawEmail = typeof emailValue === "string" ? emailValue : "";
  const email = rawEmail.trim().toLowerCase();
  const password = typeof passwordValue === "string" ? passwordValue : "";
  const emailIsValid =
    Buffer.byteLength(email, "utf8") <= MAX_EMAIL_BYTES &&
    EMAIL_PATTERN.test(email);
  const passwordIsValid =
    password.length > 0 &&
    Buffer.byteLength(password, "utf8") <= MAX_PASSWORD_BYTES;
  const address = clientAddress((await headers()).get("x-forwarded-for"));

  if (!(await registerLoginAttempt(loginAttemptStore, address, email))) {
    return { error: INVALID_CREDENTIALS };
  }

  if (!passwordIsValid) {
    return { error: INVALID_CREDENTIALS };
  }

  const user = emailIsValid
    ? await db.orm.public.User
        .where({ email })
        .select("id", "passwordHash")
        .first()
    : null;
  const passwordMatches = await verifyPassword(
    password,
    user?.passwordHash ?? null,
  );

  if (!user || !passwordMatches) {
    return { error: INVALID_CREDENTIALS };
  }

  await clearLoginAttempts(loginAttemptStore, address, email);
  await createLoginSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await revokeCurrentSession();
  redirect("/");
}
