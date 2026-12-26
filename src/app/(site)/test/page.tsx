"use client";

import {
  CircleCheck,
  CircleX,
  Clock3,
  Database,
  LoaderCircle,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type ConnectionResult =
  | { status: "checking" }
  | {
      status: "connected";
      database: string;
      version: string;
      checkedAt: string;
      latencyMs: number;
    }
  | { status: "disconnected"; message: string };

async function loadConnection(): Promise<ConnectionResult> {
  try {
    const response = await fetch("/api/test/database", { cache: "no-store" });
    const data: ConnectionResult = await response.json();

    if (!response.ok || data.status !== "connected") {
      return {
        status: "disconnected",
        message:
          data.status === "disconnected"
            ? data.message
            : "Nie udało się sprawdzić połączenia z bazą danych.",
      };
    }

    return data;
  } catch {
    return {
      status: "disconnected",
      message:
        "Nie udało się skontaktować z aplikacją. Spróbuj ponownie za chwilę.",
    };
  }
}

export default function DatabaseTestPage() {
  const [result, setResult] = useState<ConnectionResult>({
    status: "checking",
  });

  const checkConnection = useCallback(async () => {
    setResult({ status: "checking" });
    setResult(await loadConnection());
  }, []);

  useEffect(() => {
    let active = true;

    void loadConnection().then((connection) => {
      if (active) {
        setResult(connection);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const isChecking = result.status === "checking";
  const isConnected = result.status === "connected";

  return (
    <main className="flex-1 bg-slate-50 px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-violet-700">
            Narzędzia diagnostyczne
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Test połączenia z bazą
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Sprawdź, czy aplikacja może połączyć się z bazą PostgreSQL
            uruchomioną w kontenerze Docker.
          </p>
        </div>

        <section
          aria-live="polite"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex flex-col gap-5 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-center gap-4">
              <div
                className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
                  isChecking
                    ? "bg-slate-100 text-slate-500"
                    : isConnected
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-rose-50 text-rose-600"
                }`}
              >
                {isChecking ? (
                  <LoaderCircle className="size-6 animate-spin" />
                ) : isConnected ? (
                  <CircleCheck className="size-6" />
                ) : (
                  <CircleX className="size-6" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Status połączenia
                </p>
                <h2
                  className={`mt-1 text-xl font-semibold ${
                    isChecking
                      ? "text-slate-700"
                      : isConnected
                        ? "text-emerald-700"
                        : "text-rose-700"
                  }`}
                >
                  {isChecking
                    ? "Sprawdzanie połączenia…"
                    : isConnected
                      ? "Połączenie aktywne"
                      : "Brak połączenia"}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void checkConnection()}
              disabled={isChecking}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw
                className={`size-4 ${isChecking ? "animate-spin" : ""}`}
              />
              Sprawdź ponownie
            </button>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
              <Database className="mt-0.5 size-5 shrink-0 text-violet-700" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500">
                  Baza danych
                </p>
                <p className="mt-1 truncate font-semibold text-slate-900">
                  {isConnected
                    ? result.database
                    : isChecking
                      ? "Oczekiwanie na wynik"
                      : "Niedostępna"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
              <Clock3 className="mt-0.5 size-5 shrink-0 text-violet-700" />
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Czas odpowiedzi
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  {isConnected
                    ? `${result.latencyMs} ms`
                    : isChecking
                      ? "—"
                      : "Brak odpowiedzi"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 sm:col-span-2">
              <Server className="mt-0.5 size-5 shrink-0 text-violet-700" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500">
                  Serwer PostgreSQL
                </p>
                <p className="mt-1 break-words text-sm leading-6 text-slate-700">
                  {isConnected
                    ? result.version
                    : isChecking
                      ? "Informacje pojawią się po nawiązaniu połączenia."
                      : "Informacje o serwerze są niedostępne."}
                </p>
              </div>
            </div>

            {!isChecking && !isConnected && (
              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm leading-6 text-rose-800 sm:col-span-2">
                {result.message}
              </div>
            )}
          </div>
        </section>

        <div className="mt-5 flex items-start gap-3 px-1 text-sm leading-6 text-slate-500">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-slate-400" />
          <p>
            Dane połączenia są odczytywane po stronie serwera ze zmiennej{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-700">
              DATABASE_URL
            </code>{" "}
            i nie są wyświetlane w przeglądarce.
          </p>
        </div>
      </div>
    </main>
  );
}
