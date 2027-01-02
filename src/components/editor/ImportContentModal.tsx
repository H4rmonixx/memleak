"use client";

import {
  startTransition,
  useActionState,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { Download, FileUp } from "lucide-react";
import {
  importContentAction,
  type StudySetActionState,
} from "@/app/actions/study-sets";
import type { EditableFlashcard } from "@/components/dashboard/types";
import {
  ImportPreview,
  type ImportPreviewContent,
} from "@/components/editor/ImportPreview";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { actionFailure } from "@/lib/actionFailure";
import { countNoun } from "@/lib/countNoun";
import {
  decodeCsv,
  MAX_CSV_BYTES,
  MAX_CSV_ITEMS,
  parseContentCsv,
  skipDuplicates,
  type CsvContent,
} from "@/lib/study/content-csv";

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
  const [preview, setPreview] = useState<ImportPreviewContent | null>(null);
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
        <ImportPreview preview={preview} />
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
