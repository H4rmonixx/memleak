"use client";

import { useRef, useState } from "react";
import { FileUp, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import type {
  DashboardStudySet,
  EditableFlashcard,
} from "@/components/dashboard/types";
import { ContentItem } from "@/components/editor/ContentItem";
import { DetailsForm } from "@/components/editor/DetailsForm";
import { DiscardChangesModal } from "@/components/editor/DiscardChangesModal";
import { ImportContentModal } from "@/components/editor/ImportContentModal";
import { NewItemForm } from "@/components/editor/NewItemForm";
import { WipeContentButton } from "@/components/editor/WipeContentButton";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { countNoun } from "@/lib/countNoun";

type StudySetEditorProps = {
  studySet: Pick<DashboardStudySet, "id" | "title" | "description"> & {
    flashcards: EditableFlashcard[];
  };
  /** Space taken by all photos of the user, e.g. "12.4 MB of 50 MB". */
  imageUsage: string;
};

export function StudySetEditor(props: StudySetEditorProps) {
  const router = useRouter();
  const { containerRef, blockedHref, stay } = useUnsavedChangesGuard();
  const [version, setVersion] = useState(0);

  function leave(href: string) {
    stay();
    // Next.js keeps this page's state after leaving, so really discard it.
    setVersion((current) => current + 1);
    router.push(href);
  }

  return (
    <div ref={containerRef}>
      <EditorForms key={version} {...props} />
      {blockedHref !== null && (
        <DiscardChangesModal
          confirmLabel="Leave without saving"
          onDiscard={() => leave(blockedHref)}
          onKeep={stay}
        />
      )}
    </div>
  );
}

function EditorForms({ studySet, imageUsage }: StudySetEditorProps) {
  const items = studySet.flashcards;
  const [adding, setAdding] = useState(items.length === 0);
  const [importing, setImporting] = useState(false);
  const [contentMessage, setContentMessage] = useState<string | null>(null);
  const newItemRef = useRef<HTMLFormElement>(null);

  function openNewItem() {
    setAdding(true);
    // Already open, possibly out of view at the end of a long list.
    newItemRef.current?.querySelector("textarea")?.focus();
  }

  return (
    <div className="space-y-10">
      <DetailsForm studySet={studySet} />

      <section aria-labelledby="content-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="content-heading"
              className="text-2xl font-bold tracking-tight text-slate-950"
            >
              Content
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {items.length} {countNoun(items.length, "item", "items")} · Photos
              use {imageUsage}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {items.length > 0 && (
              <WipeContentButton
                studySetId={studySet.id}
                itemCount={items.length}
                onWiped={setContentMessage}
              />
            )}
            <Button
              variant="secondary"
              onClick={() => {
                setContentMessage(null);
                setImporting(true);
              }}
            >
              <FileUp aria-hidden="true" className="size-4" />
              Import CSV
            </Button>
            <Button onClick={openNewItem}>
              <Plus aria-hidden="true" className="size-4" />
              Add item
            </Button>
          </div>
        </div>

        {contentMessage && (
          <Alert variant="success" className="mb-3">
            {contentMessage}
          </Alert>
        )}
        {importing && (
          <ImportContentModal
            studySetId={studySet.id}
            existingItems={items}
            onImported={(message) => {
              setImporting(false);
              setContentMessage(message);
            }}
            onClose={() => setImporting(false)}
          />
        )}

        {items.length > 0 && (
          <ol className="mb-3 space-y-3">
            {items.map((flashcard, index) => (
              <ContentItem
                key={flashcard.id}
                studySetId={studySet.id}
                flashcard={flashcard}
                number={index + 1}
              />
            ))}
          </ol>
        )}

        {adding && (
          <NewItemForm
            formRef={newItemRef}
            studySetId={studySet.id}
            onClose={() => setAdding(false)}
          />
        )}
        {!adding && items.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-5 py-12 text-center text-sm text-slate-600">
            Nothing here yet. Add the first item.
          </p>
        )}
      </section>
    </div>
  );
}
