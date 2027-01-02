"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { Download, FileUp } from "lucide-react";
import {
  importContentAction,
  type StudySetActionState,
} from "@/app/actions/study-sets";
import { SearchInput } from "@/components/SearchInput";
import { countNoun } from "@/components/dashboard/countNoun";
import type { EditableFlashcard } from "@/components/dashboard/types";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { actionFailure } from "@/lib/actionFailure";
import {
  decodeCsv,
  MAX_CSV_BYTES,
  MAX_CSV_ITEMS,
  parseContentCsv,
  skipDuplicates,
  type CsvContent,
} from "@/lib/study/content-csv";
import type { FlashcardContent } from "@/lib/study/study-set-validation";

const COLUMNS = [
  { name: "Prompt", required: true, description: "The front of the item." },
  { name: "Answer", required: true, description: "The back of the item." },
  {
    name: "Other correct answers",
    required: false,
    description: "Separate them with |, for example auto|wóz.",
  },
  {
    name: "Wrong answers",
    required: false,
    description: "For a quiz, also separated with |.",
  },
  {
    name: "Explanation",
    required: false,
    description: "Shown after answering.",
  },
];

type ReadableContent = Extract<CsvContent, { error: null }>;
type Preview = ReadableContent & { duplicateCount: number };
type SelectedFile = { file: File; content: CsvContent };

export function ImportContentModal({
  studySetId,
  existingItems,
  onImported,
  onClose,
}: {
  studySetId: number;
  existingItems: EditableFlashcard[];
  onImported: (message: string) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<SelectedFile | null>(null);
  // Worked out once, so it does not change when the imported items appear.
  const [preview, setPreview] = useState<Preview | null>(null);
  const [state, formAction, pending] = useActionState(
    async (previousState: StudySetActionState, formData: FormData) => {
      const result = await importContentAction(
        previousState,
        formData,
      ).catch(actionFailure);
      if (result.message !== null) {
        const { message } = result;
        // In a transition, to close together with the refreshed list.
        startTransition(() => onImported(message));
      }
      return result;
    },
    { error: null, message: null },
  );

  function showPreview() {
    if (selected?.content.error === null) {
      const { items, skipped } = selected.content;
      const { newItems, duplicateCount } = skipDuplicates(items, existingItems);
      setPreview({ error: null, items: newItems, skipped, duplicateCount });
    }
  }

  if (preview && selected) {
    const { file } = selected;
    const count = preview.items.length;

    return (
      <Modal
        title="Import preview"
        description={`${file.name} · nothing is saved until you import it.`}
        size="lg"
        dismissible={!pending}
        onClose={onClose}
      >
        <ContentPreview preview={preview} />
        {state.error && (
          <Alert variant="error" className="mt-4">
            {state.error}
          </Alert>
        )}
        <form
          action={(formData) => {
            formData.set("file", file);
            formAction(formData);
          }}
          className="mt-5 flex flex-wrap justify-end gap-3"
        >
          <input type="hidden" name="studySetId" value={studySetId} />
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => setPreview(null)}
            className="mr-auto"
          >
            Back
          </Button>
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={count === 0 || pending}>
            {pending
              ? "Importing…"
              : `Import ${count} ${countNoun(count, "item", "items")}`}
          </Button>
        </form>
      </Modal>
    );
  }

  return (
    <Modal
      title="Import from CSV"
      description="Every row of the file becomes one item, added after the existing ones."
      size="lg"
      onClose={onClose}
    >
      <FormatInstructions />
      <FilePicker selected={selected} onSelect={setSelected} />
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={selected?.content.error !== null}
          onClick={showPreview}
        >
          Continue
        </Button>
      </div>
    </Modal>
  );
}

function FormatInstructions() {
  return (
    <>
      <h3 className="font-semibold text-slate-950">Columns, in this order</h3>
      <ol className="mt-2 divide-y divide-slate-100 text-sm">
        {COLUMNS.map(({ name, required, description }, index) => (
          <li
            key={name}
            className="grid gap-x-4 py-2 sm:grid-cols-[15rem_minmax(0,1fr)]"
          >
            <span className="font-medium text-slate-900">
              {index + 1}. {name}{" "}
              <span className="font-normal text-slate-500">
                ({required ? "required" : "optional"})
              </span>
            </span>
            <span className="text-slate-600">{description}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Separate columns with commas or semicolons, and put text that contains
        them in quotation marks. A header row is optional. Up to {MAX_CSV_ITEMS}{" "}
        items and 1 MB per file.
      </p>
      <a
        href="/content-example.csv"
        download="memleak-example.csv"
        className={buttonStyles({
          variant: "accent",
          size: "sm",
          className: "mt-4",
        })}
      >
        <Download aria-hidden="true" className="size-4" />
        Download example file
      </a>
    </>
  );
}

function FilePicker({
  selected,
  onSelect,
}: {
  selected: SelectedFile | null;
  onSelect: (selected: SelectedFile) => void;
}) {
  const latestFile = useRef<File>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    latestFile.current = file;

    // Copied, so that changing the file on disk later does not matter.
    const tooLarge = file.size > MAX_CSV_BYTES;
    const data = tooLarge ? null : await file.arrayBuffer();
    // Lets the same file be chosen again after it was corrected.
    input.value = "";
    if (latestFile.current !== file) {
      return;
    }
    onSelect(
      data
        ? {
            file: new File([data], file.name, { type: "text/csv" }),
            content: parseContentCsv(decodeCsv(data)),
          }
        : { file, content: { error: "The file is larger than 1 MB." } },
    );
  }

  return (
    <div className="mt-6 border-t border-slate-200 pt-5">
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={buttonStyles({
            variant: "secondary",
            className:
              "relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet-700",
          })}
        >
          <FileUp aria-hidden="true" className="size-4" />
          {selected ? "Choose another file" : "Choose CSV file"}
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="CSV file"
            onChange={handleChange}
            className="sr-only"
          />
        </label>
        {selected && (
          <span
            role="status"
            className="min-w-0 break-all text-sm text-slate-600"
          >
            {selected.file.name}
          </span>
        )}
      </div>
      {selected?.content.error && (
        <Alert variant="error" className="mt-4">
          {selected.content.error}
        </Alert>
      )}
    </div>
  );
}

function ContentPreview({ preview }: { preview: Preview }) {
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
