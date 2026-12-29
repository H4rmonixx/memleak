"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type LoginActionState } from "@/app/actions/auth";
import { Logo } from "@/components/Logo";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";

const initialState: LoginActionState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
      <div className="mb-8 flex flex-col items-center text-center">
        <Logo className="mb-4 w-12" />
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-700">
          MemLeak
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Zaloguj się
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Wprowadź adres e-mail i hasło do swojego konta.
        </p>
      </div>

      <form action={formAction} className="space-y-5">
        <InputField
          name="email"
          label="Adres e-mail"
          type="email"
          autoComplete="username"
          maxLength={254}
          required
        />
        <InputField
          name="password"
          label="Hasło"
          type="password"
          autoComplete="current-password"
          maxLength={1024}
          required
        />

        {state.error && <Alert variant="error">{state.error}</Alert>}

        <Button type="submit" disabled={pending} className="min-h-11 w-full">
          {pending ? "Logowanie…" : "Zaloguj się"}
        </Button>
      </form>

      <Link
        href="/"
        className="mt-6 block text-center text-sm text-slate-500 transition hover:text-violet-700"
      >
        Wróć na stronę główną
      </Link>
    </section>
  );
}
