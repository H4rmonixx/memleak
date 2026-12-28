"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { ModalBackdrop } from "@/components/ModalBackdrop";
import { SearchInput } from "@/components/SearchInput";
import { PublicStudySetPinButton } from "@/components/dashboard/PublicStudySetPinButton";
import { StudySetGrid } from "@/components/dashboard/StudySetGrid";
import type { DashboardStudySet } from "@/components/dashboard/types";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export function PublicStudySetLibraryModal({
  sets,
  isActive,
  onClose,
  onSelect,
  zIndex,
}: {
  sets: DashboardStudySet[];
  isActive: boolean;
  onClose: () => void;
  onSelect: (id: number) => void;
  zIndex?: number;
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

  useEscapeKey(onClose, isActive);

  return (
    <ModalBackdrop
      className="z-[70]"
      onClose={isActive ? onClose : undefined}
      zIndex={zIndex}
    >
      <section
        role="dialog"
        aria-modal={isActive}
        inert={!isActive}
        aria-labelledby="public-study-set-library-title"
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-6 sm:px-7">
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
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search sets or creators…"
            ariaLabel="Search the public study set library"
            labelClassName="relative mb-5 block max-w-xl"
            inputClassName="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
          />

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
    </ModalBackdrop>
  );
}
