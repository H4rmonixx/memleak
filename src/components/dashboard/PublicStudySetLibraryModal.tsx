"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { PublicStudySetPinButton } from "@/components/dashboard/PublicStudySetPinButton";
import { StudySetGrid } from "@/components/dashboard/StudySetGrid";
import type { DashboardStudySet } from "@/components/dashboard/types";

export function PublicStudySetLibraryModal({
  sets,
  onClose,
  onSelect,
}: {
  sets: DashboardStudySet[];
  onClose: () => void;
  onSelect: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  const filteredSets = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("en-US");
    if (!normalizedQuery) {
      return sets;
    }

    return sets.filter((studySet) =>
      [studySet.title, studySet.description, studySet.creatorName]
        .filter((value): value is string => Boolean(value))
        .some((value) =>
          value.toLocaleLowerCase("en-US").includes(normalizedQuery),
        ),
    );
  }, [query, sets]);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="public-study-set-library-title"
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
          <div>
            <h2
              id="public-study-set-library-title"
              className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
            >
              Public study set library
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close library"
            onClick={onClose}
            className="cursor-pointer rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-700"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-7">
          <p className="mb-5 text-sm leading-6 text-slate-600">
            Pin public study sets to your dashboard while they remain owned by
            their creators.
          </p>
          <label className="relative mb-5 block max-w-xl">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search sets or creators…"
              aria-label="Search the public study set library"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>

          {filteredSets.length > 0 ? (
            <StudySetGrid
              sets={filteredSets}
              onSelect={onSelect}
              layout="list"
              renderAction={(studySet) => (
                <PublicStudySetPinButton
                  studySetId={studySet.id}
                  isPinned={studySet.isPinned}
                />
              )}
            />
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-600">
              {sets.length > 0
                ? "No public study sets match your search."
                : "There are no public study sets to display."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
