"use client";

import { useEffect, useRef, useState } from "react";
import { SearchInput } from "@/components/SearchInput";
import { countNoun } from "@/lib/countNoun";
import type { CsvContent } from "@/lib/study/content-csv";
import type { FlashcardContent } from "@/lib/study/study-set-validation";

export type ImportPreviewContent = Extract<CsvContent, { error: null }> & {
  duplicateCount: number;
};

/** What an import will add, and which rows it will skip. */
export function ImportPreview({
  preview,
}: {
  preview: ImportPreviewContent;
}) {
  const { items, skipped, duplicateCount } = preview;
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const foundItems = items.filter(({ content }) =>
    [
      content.front,
      content.back,
      ...content.acceptedAnswers,
      ...content.wrongAnswers,
      content.explanation ?? "",
    ].some((text) => text.toLocaleLowerCase().includes(query)),
  );
  const topRef = useRef<HTMLDivElement>(null);

  // The previous step may have been scrolled down.
  useEffect(() => {
    topRef.current?.parentElement?.scrollTo(0, 0);
  }, []);

  return (
    <div ref={topRef} className="space-y-5 text-sm">
      {skipped.length > 0 && (
        <section
          aria-labelledby="skipped-rows"
          className="rounded-lg border border-rose-200 bg-rose-50 text-rose-800"
        >
          <h3 id="skipped-rows" className="px-3 pt-2 font-semibold">
            {skipped.length} {countNoun(skipped.length, "row", "rows")} with
            errors will be skipped
          </h3>
          <ul
            tabIndex={0}
            aria-labelledby="skipped-rows"
            className="mt-1 max-h-32 space-y-1 overflow-y-auto px-3 pb-2 focus-visible:outline-2 focus-visible:outline-violet-700"
          >
            {skipped.map(({ line, message }) => (
              <li key={line}>
                <span className="font-medium">Line {line}:</span> {message}
              </li>
            ))}
          </ul>
        </section>
      )}

      {duplicateCount > 0 && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-600">
          <span className="font-semibold text-slate-900">
            {duplicateCount}{" "}
            {countNoun(duplicateCount, "duplicate", "duplicates")} will be
            skipped
          </span>{" "}
          – identical to an item in this set or to an earlier row.
        </p>
      )}

      <section aria-labelledby="ready-items">
        <h3 id="ready-items" className="font-semibold text-slate-950">
          {items.length} {countNoun(items.length, "item", "items")} ready to
          import
        </h3>
        {items.length > 0 && (
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search items..."
            ariaLabel="Search items to import"
            className="mt-2"
          />
        )}
        <p role="status" className="sr-only">
          {query && `${foundItems.length} of ${items.length} items found`}
        </p>
        {items.length > 0 && (
          <ol
            tabIndex={0}
            aria-labelledby="ready-items"
            // A longer list keeps its height, so searching does not move the
            // modal.
            className={`mt-2 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 focus-visible:outline-2 focus-visible:outline-violet-700 ${
              items.length > 5 ? "h-[32vh]" : "max-h-[32vh]"
            }`}
          >
            {foundItems.length === 0 && (
              <li className="px-3 py-6 text-center text-slate-500">
                No items match your search.
              </li>
            )}
            {foundItems.map(({ line, content: item }) => (
              <li
                key={line}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 px-3 py-2.5 sm:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)]"
              >
                <span
                  title={`Line ${line}`}
                  className="row-span-3 text-slate-400 tabular-nums sm:row-span-2"
                >
                  {line}
                </span>
                <span className="wrap-anywhere font-medium text-slate-900">
                  {item.front}
                </span>
                <span className="wrap-anywhere text-slate-700">{item.back}</span>
                <ItemOptions item={item} />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function ItemOptions({ item }: { item: FlashcardContent }) {
  const options = [
    { label: "Also correct", value: item.acceptedAnswers.join(" | ") },
    { label: "Wrong", value: item.wrongAnswers.join(" | ") },
    { label: "Explanation", value: item.explanation },
  ].filter(({ value }) => value);

  if (options.length === 0) {
    return null;
  }
  return (
    <dl className="space-y-0.5 text-xs text-slate-500 sm:col-span-2">
      {options.map(({ label, value }) => (
        <div key={label} className="wrap-anywhere">
          <dt className="inline font-medium">{label}: </dt>
          <dd className="inline">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
