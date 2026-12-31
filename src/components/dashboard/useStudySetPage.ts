import { useEffect, useRef, useState } from "react";
import type {
  DashboardStudySet,
  StudySetCollection,
} from "@/components/dashboard/types";
import type { Page } from "@/lib/pagination";

const SEARCH_DELAY_MS = 250;

export type StudySetPage = Page<DashboardStudySet>;

type LoadedPage = {
  search: string;
  page: number;
  /** Null when loading failed. */
  data: StudySetPage | null;
  refreshKey: unknown;
};

async function fetchStudySetPage(
  collection: StudySetCollection,
  search: string,
  page: number,
  signal: AbortSignal,
): Promise<StudySetPage> {
  const params = new URLSearchParams({
    collection,
    search,
    page: String(page),
  });
  const response = await fetch(`/api/study-sets?${params}`, {
    signal,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Could not load study sets.");
  }
  return response.json();
}

/** Loads one page of a collection at a time, with a search. */
export function useStudySetPage({
  collection,
  refreshKey,
  firstPage,
}: {
  collection: StudySetCollection;
  /** Changes when the sets may have changed; the open page loads again. */
  refreshKey: unknown;
  /** The first page without a search, when the server already sent it. */
  firstPage?: StudySetPage;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<LoadedPage | null>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  const readyPage = search === "" && page === 1 ? firstPage : undefined;
  const hasReadyPage = readyPage !== undefined;

  useEffect(() => {
    if (hasReadyPage) {
      return;
    }

    const controller = new AbortController();

    async function load() {
      let data: StudySetPage | null = null;
      try {
        data = await fetchStudySetPage(
          collection,
          search,
          page,
          controller.signal,
        );
      } catch {
        // Shown as an error, unless a newer request replaced this one.
      }
      if (!controller.signal.aborted) {
        setLoaded({ search, page, data, refreshKey });
      }
    }

    void load();
    return () => controller.abort();
  }, [collection, search, page, refreshKey, attempt, hasReadyPage]);

  useEffect(() => () => clearTimeout(searchTimeout.current), []);

  const isLoaded = loaded?.search === search && loaded.page === page;

  return {
    query,
    search,
    /** Until the requested page arrives, the previous one. */
    data: readyPage ?? (loaded ? loaded.data : firstPage) ?? null,
    isLoading: query.trim() !== search || (!hasReadyPage && !isLoaded),
    isRefreshing:
      !hasReadyPage && isLoaded && loaded.refreshKey !== refreshKey,
    failed: !hasReadyPage && isLoaded && loaded.data === null,
    requestedPage: page,
    changeQuery(nextQuery: string) {
      setQuery(nextQuery);
      clearTimeout(searchTimeout.current);
      searchTimeout.current = setTimeout(() => {
        setSearch(nextQuery.trim());
        setPage(1);
      }, SEARCH_DELAY_MS);
    },
    changePage(nextPage: number) {
      if (hasReadyPage) {
        // Otherwise an older page would show up while the next one loads.
        setLoaded(null);
      }
      setPage(nextPage);
    },
    retry() {
      setLoaded(null);
      setAttempt((attempt) => attempt + 1);
    },
  };
}
