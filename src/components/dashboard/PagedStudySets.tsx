"use client";

import { useRef, type ReactNode } from "react";
import { SearchInput } from "@/components/SearchInput";
import { StudySetGrid } from "@/components/dashboard/StudySetGrid";
import { StudySetGridSkeleton } from "@/components/dashboard/StudySetGridSkeleton";
import type {
  DashboardStudySet,
  StudySetCollection,
} from "@/components/dashboard/types";
import {
  useStudySetPage,
  type StudySetPage,
} from "@/components/dashboard/useStudySetPage";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";

/** A searchable list of study sets that loads one page at a time. */
export function PagedStudySets({
  collection,
  refreshKey,
  firstPage,
  layout = "grid",
  searchLabel,
  searchPlaceholder,
  emptyMessage,
  onSelect,
  renderAction,
}: {
  collection: StudySetCollection;
  refreshKey: unknown;
  firstPage?: StudySetPage;
  layout?: "grid" | "list";
  searchLabel: string;
  searchPlaceholder: string;
  emptyMessage: string;
  onSelect: (studySet: DashboardStudySet) => void;
  renderAction?: (
    studySet: DashboardStudySet,
    isRefreshing: boolean,
  ) => ReactNode;
}) {
  const {
    query,
    search,
    data,
    isLoading,
    isRefreshing,
    failed,
    requestedPage,
    changeQuery,
    changePage,
    retry,
  } = useStudySetPage({ collection, refreshKey, firstPage });
  const topRef = useRef<HTMLDivElement>(null);

  return (
    <div className="space-y-4">
      <div ref={topRef} className="scroll-m-6">
        <SearchInput
          value={query}
          onChange={changeQuery}
          placeholder={searchPlaceholder}
          ariaLabel={searchLabel}
          className="max-w-md"
        />
      </div>

      {failed ? (
        <Alert variant="error">
          <span className="flex flex-wrap items-center justify-between gap-3">
            Could not load study sets.
            <Button variant="secondary" size="xs" onClick={retry}>
              Try again
            </Button>
          </span>
        </Alert>
      ) : !data ? (
        <StudySetGridSkeleton layout={layout} />
      ) : (
        <div
          aria-busy={isLoading}
          className={`space-y-6 transition-opacity motion-reduce:transition-none ${
            isLoading ? "opacity-50" : ""
          }`}
        >
          {data.items.length > 0 ? (
            <StudySetGrid
              sets={data.items}
              onSelect={onSelect}
              layout={layout}
              renderAction={
                renderAction &&
                ((studySet) => renderAction(studySet, isRefreshing))
              }
            />
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-5 py-8 text-sm text-slate-600">
              {search ? "No study sets match your search." : emptyMessage}
            </p>
          )}
          <Pagination
            page={
              isLoading ? Math.min(requestedPage, data.pageCount) : data.page
            }
            pageCount={data.pageCount}
            ariaLabel="Study set pages"
            onPageChange={(page) => {
              changePage(page);
              topRef.current?.scrollIntoView({ block: "nearest" });
            }}
          />
        </div>
      )}
    </div>
  );
}
