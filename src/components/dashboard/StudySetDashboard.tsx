"use client";

import { useActionState, useEffect, useState } from "react";
import { Globe2, LockKeyhole, X } from "lucide-react";
import {
  createStudySessionAction,
  type CreateStudySessionState,
} from "@/app/actions/study-sessions";

export type DashboardStudySession = {
  id: number;
  mode: "normal" | "spaced_repetition";
  startedAt: string;
  endedAt: string | null;
};

export type DashboardStudySet = {
  id: number;
  title: string;
  description: string | null;
  isPublic: boolean;
  ownership: "owned" | "shared";
  sharedBy: string | null;
  permission: "read" | "edit" | null;
  flashcards: {
    id: number;
    front: string;
    back: string;
    position: number;
  }[];
  sessions: DashboardStudySession[];
};

const initialActionState: CreateStudySessionState = {
  error: null,
  studySetId: null,
};

function countNoun(count: number, one: string, few: string, many: string) {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;

  if (count === 1) {
    return one;
  }

  if (
    lastDigit >= 2 &&
    lastDigit <= 4 &&
    (lastTwoDigits < 12 || lastTwoDigits > 14)
  ) {
    return few;
  }

  return many;
}

function StudySetCards({
  sets,
  onSelect,
}: {
  sets: DashboardStudySet[];
  onSelect: (id: number) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sets.map((studySet) => (
        <button
          key={studySet.id}
          type="button"
          onClick={() => onSelect(studySet.id)}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-semibold text-slate-950 group-hover:text-violet-800">
              {studySet.title}
            </h3>
            {studySet.isPublic ? (
              <Globe2
                aria-label="Publiczny zestaw"
                className="mt-1 size-4 shrink-0 text-slate-400"
              />
            ) : (
              <LockKeyhole
                aria-label="Prywatny zestaw"
                className="mt-1 size-4 shrink-0 text-slate-400"
              />
            )}
          </div>
          {studySet.ownership === "shared" && (
            <p className="mt-1 text-xs font-medium text-violet-700">
              Udostępnił: {studySet.sharedBy || "użytkownik"}
              {studySet.permission === "read" ? " · tylko odczyt" : ""}
            </p>
          )}
          <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">
            {studySet.description || "Brak opisu zestawu."}
          </p>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm text-slate-500">
            <span>
              {studySet.flashcards.length}{" "}
              {countNoun(
                studySet.flashcards.length,
                "fiszka",
                "fiszki",
                "fiszek",
              )}
            </span>
            <span>
              {studySet.sessions.length}{" "}
              {countNoun(studySet.sessions.length, "sesja", "sesje", "sesji")}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}

export function StudySetDashboard({
  ownedSets,
  sharedSets,
}: {
  ownedSets: DashboardStudySet[];
  sharedSets: DashboardStudySet[];
}) {
  const sets = [...ownedSets, ...sharedSets];
  const [selectedSetId, setSelectedSetId] = useState<number | null>(null);
  const [actionState, formAction, pending] = useActionState(
    createStudySessionAction,
    initialActionState,
  );
  const selectedSet =
    sets.find((studySet) => studySet.id === selectedSetId) ?? null;

  useEffect(() => {
    if (!selectedSet) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedSetId(null);
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selectedSet]);

  return (
    <>
      <div className="space-y-10">
        <section aria-labelledby="owned-study-sets-title">
          <h2
            id="owned-study-sets-title"
            className="mb-4 text-xl font-semibold text-slate-900"
          >
            Moje zestawy
          </h2>
          {ownedSets.length > 0 ? (
            <StudySetCards sets={ownedSets} onSelect={setSelectedSetId} />
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-sm text-slate-600">
              Nie masz jeszcze własnych zestawów.
            </p>
          )}
        </section>
        <section aria-labelledby="shared-study-sets-title">
          <h2
            id="shared-study-sets-title"
            className="mb-4 text-xl font-semibold text-slate-900"
          >
            Udostępnione dla mnie
          </h2>
          {sharedSets.length > 0 ? (
            <StudySetCards sets={sharedSets} onSelect={setSelectedSetId} />
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-sm text-slate-600">
              Brak udostępnionych dla Ciebie zestawów.
            </p>
          )}
        </section>
      </div>

      {selectedSet && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="study-set-modal-title"
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-7">
              <div className="min-w-0">
                <p className="text-sm font-medium text-violet-700">
                  Podgląd zestawu
                </p>
                <h2
                  id="study-set-modal-title"
                  className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-950"
                >
                  {selectedSet.title}
                </h2>
                {selectedSet.description && (
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {selectedSet.description}
                  </p>
                )}
                {selectedSet.ownership === "shared" && (
                  <p className="mt-2 text-sm text-violet-700">
                    Udostępnił: {selectedSet.sharedBy || "użytkownik"}
                    {selectedSet.permission === "read"
                      ? " · tylko odczyt"
                      : ""}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Zamknij podgląd"
                onClick={() => setSelectedSetId(null)}
                className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-700"
              >
                <X className="size-5" />
              </button>
            </header>

            <div className="overflow-y-auto p-5 sm:p-7">
              <section aria-labelledby="study-sessions-title">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3
                    id="study-sessions-title"
                    className="text-lg font-semibold text-slate-900"
                  >
                    Sesje nauki
                  </h3>
                  <span className="text-sm text-slate-500">
                    {selectedSet.sessions.length}{" "}
                    {countNoun(
                      selectedSet.sessions.length,
                      "sesja",
                      "sesje",
                      "sesji",
                    )}
                  </span>
                </div>
                {selectedSet.sessions.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    Nie rozpoczęto jeszcze sesji dla tego zestawu.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {selectedSet.sessions.map((session) => (
                      <li
                        key={session.id}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-slate-900">
                            {session.mode === "normal"
                              ? "Tryb normalny"
                              : "Powtórki FSRS"}
                          </p>
                          <p className="mt-1 text-slate-500">
                            Rozpoczęto: {session.startedAt}
                            {session.endedAt
                              ? ` · Zakończono: ${session.endedAt}`
                              : ""}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            session.endedAt
                              ? "bg-slate-100 text-slate-600"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {session.endedAt ? "Zakończona" : "Otwarta"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section
                aria-labelledby="new-session-title"
                className="mt-8 border-t border-slate-100 pt-6"
              >
                <h3
                  id="new-session-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Otwórz nową sesję
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Wybierz tryb. Sesja zostanie zapisana; strona nauki jest w
                  przygotowaniu.
                </p>

                {actionState.error &&
                  actionState.studySetId === selectedSet.id && (
                    <p
                      role="alert"
                      className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
                    >
                      {actionState.error}
                    </p>
                  )}

                {actionState.studySetId === selectedSet.id &&
                  actionState.error === null && (
                    <p
                      role="status"
                      className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                    >
                      Sesja została otwarta.
                    </p>
                  )}

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <form action={formAction}>
                    <input
                      type="hidden"
                      name="studySetId"
                      value={selectedSet.id}
                    />
                    <input type="hidden" name="mode" value="normal" />
                    <button
                      type="submit"
                      disabled={pending}
                      className="w-full cursor-pointer rounded-xl border border-violet-200 bg-violet-50 p-4 text-left transition hover:border-violet-400 hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      <span className="block font-semibold text-violet-900">
                        Tryb normalny
                      </span>
                      <span className="mt-1 block text-sm text-violet-800">
                        Bez algorytmu powtórek
                      </span>
                    </button>
                  </form>
                  <form action={formAction}>
                    <input
                      type="hidden"
                      name="studySetId"
                      value={selectedSet.id}
                    />
                    <input
                      type="hidden"
                      name="mode"
                      value="spaced_repetition"
                    />
                    <button
                      type="submit"
                      disabled={pending}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-300 hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      <span className="block font-semibold text-slate-900">
                        Powtórki FSRS
                      </span>
                      <span className="mt-1 block text-sm text-slate-600">
                        Zaplanowane powtórki fiszek
                      </span>
                    </button>
                  </form>
                </div>
              </section>

              <section
                aria-labelledby="flashcards-title"
                className="mt-8 border-t border-slate-100 pt-6"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3
                    id="flashcards-title"
                    className="text-lg font-semibold text-slate-900"
                  >
                    Fiszki
                  </h3>
                  <span className="text-sm text-slate-500">
                    {selectedSet.flashcards.length}{" "}
                    {countNoun(
                      selectedSet.flashcards.length,
                      "karta",
                      "karty",
                      "kart",
                    )}
                  </span>
                </div>
                {selectedSet.flashcards.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    Ten zestaw nie zawiera jeszcze fiszek.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <span>Przód</span>
                      <span>Tył</span>
                    </div>
                    {selectedSet.flashcards.map((flashcard) => (
                      <div
                        key={flashcard.id}
                        className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                      >
                        <p className="break-words font-medium text-slate-900">
                          {flashcard.front}
                        </p>
                        <p className="break-words text-slate-600">
                          {flashcard.back}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
