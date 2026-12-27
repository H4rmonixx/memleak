"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { StudySetGrid } from "@/components/dashboard/StudySetGrid";
import type { DashboardStudySet } from "@/components/dashboard/types";

export function StudySetSection({
  id,
  title,
  description,
  sets,
  onSelect,
  emptyMessage,
  searchPlaceholder,
  headerAction,
  renderAction,
}: {
  id: string;
  title: string;
  description: string;
  sets: DashboardStudySet[];
  onSelect: (id: number) => void;
  emptyMessage: string;
  searchPlaceholder: string;
  headerAction?: ReactNode;
  renderAction?: (studySet: DashboardStudySet) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const filteredSets = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("en-US");
    if (!normalizedQuery) {
      return sets;
    }

    return sets.filter((studySet) =>
      [
        studySet.title,
        studySet.description,
        studySet.creatorName,
        studySet.sharedBy,
      ]
        .filter((value): value is string => Boolean(value))
        .some((value) =>
          value.toLocaleLowerCase("en-US").includes(normalizedQuery),
        ),
    );
  }, [query, sets]);

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2
              id={`${id}-title`}
              className="text-xl font-bold tracking-tight text-slate-950"
            >
              {title}
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {headerAction}
      </div>

      <label className="relative block max-w-md">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={`Search in section: ${title}`}
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
        />
      </label>

      {filteredSets.length > 0 ? (
        <StudySetGrid
          sets={filteredSets}
          onSelect={onSelect}
          renderAction={renderAction}
        />
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-5 py-8 text-sm text-slate-600">
          {sets.length > 0
            ? "No study sets match your search."
            : emptyMessage}
        </p>
      )}
    </section>
  );
}
