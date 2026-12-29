"use client";

import { useEffect, useRef, useState } from "react";
import { SearchInput } from "@/components/SearchInput";
import { PublicStudySetLibrarySkeleton } from "@/components/dashboard/PublicStudySetLibrarySkeleton";
import { PublicStudySetPinButton } from "@/components/dashboard/PublicStudySetPinButton";
import { StudySetGrid } from "@/components/dashboard/StudySetGrid";
import type { DashboardStudySet } from "@/components/dashboard/types";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type {
  PublicLibraryPage,
  PublicLibraryStudySet,
} from "@/lib/study/public-library";

const SEARCH_DELAY_MS = 250;

type LibraryResult = PublicLibraryPage & { search: string; failed: boolean };

async function fetchLibraryPage(
  search: string,
  offset: number,
  signal: AbortSignal,
): Promise<PublicLibraryPage> {
  const params = new URLSearchParams({ search, offset: String(offset) });
  const response = await fetch(`/api/public-study-sets?${params}`, { signal });
  if (!response.ok) {
    throw new Error("Could not load the public library.");
  }
  return response.json();
}

function toDashboardStudySet(
  studySet: PublicLibraryStudySet,
): DashboardStudySet {
  return {
    ...studySet,
    isPublic: true,
    ownership: "public",
    sharedBy: null,
    permission: null,
    isPinned: false,
    sharedWithUserIds: [],
    sessions: [],
  };
}

export function PublicStudySetLibraryModal({
  knownPublicSets,
  isActive,
  onClose,
  onSelect,
  zIndex,
}: {
  /** Public sets already on the dashboard, with the user's pins and sessions. */
  knownPublicSets: DashboardStudySet[];
  isActive: boolean;
  onClose: () => void;
  onSelect: (studySet: DashboardStudySet) => void;
  zIndex?: number;
}) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<LibraryResult | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const search = query.trim();
  const isSearching = result?.search !== search;

  useEffect(() => {
    const controller = new AbortController();
    requestRef.current = controller;

    const timeout = setTimeout(async () => {
      try {
        const page = await fetchLibraryPage(search, 0, controller.signal);
        if (!controller.signal.aborted) {
          setResult({ ...page, search, failed: false });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ studySets: [], hasMore: false, search, failed: true });
        }
      }
    }, SEARCH_DELAY_MS);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [search]);

  async function loadMore() {
    const signal = requestRef.current?.signal;
    if (!result || !signal) {
      return;
    }

    setLoadingMore(true);
    try {
      const page = await fetchLibraryPage(
        result.search,
        result.studySets.length,
        signal,
      );
      if (!signal.aborted) {
        const loadedIds = new Set(result.studySets.map(({ id }) => id));
        setResult({
          ...result,
          studySets: [
            ...result.studySets,
            ...page.studySets.filter(({ id }) => !loadedIds.has(id)),
          ],
          hasMore: page.hasMore,
          failed: false,
        });
      }
    } catch {
      if (!signal.aborted) {
        setResult({ ...result, failed: true });
      }
    } finally {
      setLoadingMore(false);
    }
  }

  const knownSetsById = new Map(knownPublicSets.map((set) => [set.id, set]));
  const sets = (result?.studySets ?? []).map(
    (studySet) =>
      knownSetsById.get(studySet.id) ?? toDashboardStudySet(studySet),
  );

  return (
    <Modal
      title="Public study set library"
      description="Pin public study sets to your dashboard while they remain owned by their creators."
      size="xl"
      closeLabel="Close library"
      isActive={isActive}
      zIndex={zIndex}
      onClose={onClose}
    >
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search sets or creators…"
        ariaLabel="Search the public study set library"
        className="mb-5 max-w-xl"
      />

      {result?.failed && !isSearching && (
        <Alert variant="error" className="mb-5">
          Could not load study sets. Please try again.
        </Alert>
      )}

      {isSearching ? (
        <PublicStudySetLibrarySkeleton />
      ) : sets.length > 0 ? (
        <StudySetGrid
          sets={sets}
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
        !result?.failed && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-600">
            {search
              ? "No public study sets match your search."
              : "There are no public study sets to display."}
          </p>
        )
      )}

      {result?.hasMore && !isSearching && (
        <div className="mt-5 text-center">
          <Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </Modal>
  );
}
