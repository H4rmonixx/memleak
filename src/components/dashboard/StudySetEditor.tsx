"use client";

import {
  startTransition,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import { Check, ChevronRight, FileUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createFlashcardAction,
  updateFlashcardAction,
  updateStudySetAction,
  type FlashcardActionState,
  type FlashcardFormValues,
  type StudySetActionState,
} from "@/app/actions/study-sets";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import { countNoun } from "@/components/dashboard/countNoun";
import { FlashcardImageField } from "@/components/dashboard/FlashcardImageField";
import { FlashcardThumbnail } from "@/components/dashboard/FlashcardThumbnail";
import { ImportContentModal } from "@/components/dashboard/ImportContentModal";
import { StudySetDetailsFields } from "@/components/dashboard/StudySetDetailsFields";
import type {
  DashboardStudySet,
  EditableFlashcard,
  FlashcardImage,
} from "@/components/dashboard/types";
import { WipeContentButton } from "@/components/dashboard/WipeContentButton";
import { LogoTile } from "@/components/LogoTile";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextareaField } from "@/components/ui/Input";
import { useSaveForm } from "@/hooks/useSaveForm";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import {
  MAX_EXPLANATION_LENGTH,
  MAX_FLASHCARD_SIDE_LENGTH,
} from "@/lib/study/study-set-validation";
import { hasUnsavedChanges } from "@/lib/unsavedChanges";

const initialState: StudySetActionState = {
  error: null,
  message: null,
};

const initialFlashcardState: FlashcardActionState = initialState;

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

function DiscardChangesModal({
  confirmLabel = "Discard changes",
  onDiscard,
  onKeep,
}: {
  confirmLabel?: string;
  onDiscard: () => void;
  onKeep: () => void;
}) {
  return (
    <ConfirmationModal
      title="You have unsaved changes"
      description="If you continue, they will be lost."
      confirmLabel={confirmLabel}
      cancelLabel="Keep editing"
      variant="danger"
      onConfirm={onDiscard}
      onCancel={onKeep}
    />
  );
}

/** Closes a form, asking first when it has unsaved changes. */
function useCloseForm(onClose: () => void) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  return {
    requestClose: (event: MouseEvent<HTMLButtonElement>) => {
      const { form } = event.currentTarget;
      if (form && hasUnsavedChanges(form)) {
        setConfirmingDiscard(true);
      } else {
        onClose();
      }
    },
    discardModal: confirmingDiscard && (
      <DiscardChangesModal
        onDiscard={onClose}
        onKeep={() => setConfirmingDiscard(false)}
      />
    ),
  };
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

const CARD_STYLES = "rounded-2xl border bg-white shadow-sm";

/** A card that is being edited. */
const OPEN_CARD_STYLES = `${CARD_STYLES} border-violet-400 p-4 sm:p-6`;

function DetailsForm({
  studySet,
}: {
  studySet: Pick<DashboardStudySet, "id" | "title" | "description">;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useSaveForm(
    formRef,
    updateStudySetAction,
    initialState,
  );
  const [unsaved, setUnsaved] = useState(false);
  const showButton = unsaved || pending;

  return (
    <form
      ref={formRef}
      action={formAction}
      aria-label="Study set details"
      className={`${CARD_STYLES} border-slate-200 p-4 sm:p-6`}
      onChange={() => setUnsaved(true)}
      // React resets the form after every action.
      onReset={() => setUnsaved(false)}
    >
      <input type="hidden" name="studySetId" value={studySet.id} />
      <div className="grid gap-x-10 gap-y-5 sm:grid-cols-[2fr_3fr]">
        <StudySetDetailsFields
          appearance="quiet"
          title={studySet.title}
          description={studySet.description}
        />
      </div>
      {(showButton || state.error || state.message) && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {showButton && (
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          )}
          {(!showButton || state.error) && <ActionFeedback state={state} />}
        </div>
      )}
    </form>
  );
}

function ContentItem({
  studySetId,
  flashcard,
  number,
}: {
  studySetId: number;
  flashcard: EditableFlashcard;
  number: number;
}) {
  const [editing, setEditing] = useState(false);
  const [wasEdited, setWasEdited] = useState(false);

  if (editing) {
    return (
      <li>
        <ItemForm
          studySetId={studySetId}
          flashcard={flashcard}
          number={number}
          onClose={() => {
            setEditing(false);
            setWasEdited(true);
          }}
        />
      </li>
    );
  }

  const [front, back] = (["front", "back"] as const).map((side) => ({
    text: flashcard[side],
    image: flashcard.images.find((image) => image.side === side),
  }));

  return (
    <li
      className={`${CARD_STYLES} group relative grid grid-cols-[2.125rem_minmax(0,1fr)_1rem] items-center gap-x-4 gap-y-2 border-slate-200 p-4 transition hover:border-violet-300 hover:shadow-md sm:grid-cols-[2.125rem_minmax(0,1fr)_minmax(0,1fr)_1rem] sm:gap-x-6 sm:px-6`}
    >
      <span className="row-span-2 self-start sm:row-span-1 sm:self-center">
        <LogoTile>{number}</LogoTile>
      </span>
      <div className="flex min-w-0 items-center gap-3">
        {front.image && (
          <span className="relative z-10 inline-flex">
            <FlashcardThumbnail image={front.image} text={front.text} />
          </span>
        )}
        {/* Covers the whole row; photos stay clickable above it. */}
        <button
          type="button"
          aria-label={`Edit item ${number}: ${front.text}`}
          autoFocus={wasEdited}
          onClick={() => setEditing(true)}
          className="min-w-0 cursor-pointer text-left font-medium text-slate-900 outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-violet-700"
        >
          <span className="line-clamp-2 wrap-anywhere">{front.text}</span>
        </button>
      </div>
      <Pencil
        aria-hidden="true"
        className="size-4 text-slate-300 transition-colors group-hover:text-violet-700 sm:order-last"
      />
      <div className="col-start-2 flex min-w-0 items-center gap-3 border-slate-200 sm:col-start-auto sm:min-h-10 sm:border-l sm:pl-6">
        {back.image && (
          <span className="relative z-10 inline-flex">
            <FlashcardThumbnail image={back.image} text={back.text} />
          </span>
        )}
        <p className="line-clamp-2 min-w-0 wrap-anywhere text-slate-600">
          {back.text}
        </p>
      </div>
    </li>
  );
}

function NewItemForm({
  formRef,
  studySetId,
  onClose,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  studySetId: number;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useSaveForm(
    formRef,
    createFlashcardAction,
    initialFlashcardState,
  );

  const { requestClose, discardModal } = useCloseForm(onClose);

  // Ready for the next item, so that many can be typed in a row.
  useEffect(() => {
    if (state.message) {
      formRef.current?.querySelector("textarea")?.focus();
    }
  }, [state, formRef]);

  return (
    <>
      <form
        ref={formRef}
        action={formAction}
        aria-label="New item"
        data-unsaved={state.values ? "" : undefined}
        className={OPEN_CARD_STYLES}
      >
        <input type="hidden" name="studySetId" value={studySetId} />
        <div className="mb-5 flex items-center gap-4">
          <LogoTile>
            <Plus aria-hidden="true" className="size-4" />
          </LogoTile>
          <h3 className="font-semibold text-slate-950">New item</h3>
        </div>
        <ItemFields values={state.values} />
        <MoreOptions values={state.values} />
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <ActionFeedback state={state} />
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={requestClose}
          >
            Close
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Adding…" : "Add"}
          </Button>
        </div>
      </form>
      {discardModal}
    </>
  );
}

function ItemForm({
  studySetId,
  flashcard,
  number,
  onClose,
}: {
  studySetId: number;
  flashcard: EditableFlashcard;
  number: number;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useSaveForm(
    formRef,
    async (previousState: FlashcardActionState, formData: FormData) => {
      const result = await updateFlashcardAction(previousState, formData);
      if (!result.error) {
        // In a transition, to close together with the refreshed list.
        startTransition(onClose);
      }
      return result;
    },
    initialFlashcardState,
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { requestClose, discardModal } = useCloseForm(onClose);
  const values = state.values ?? {
    front: flashcard.front,
    back: flashcard.back,
    acceptedAnswers: flashcard.acceptedAnswers.join("\n"),
    wrongAnswers: flashcard.wrongAnswers.join("\n"),
    explanation: flashcard.explanation ?? "",
  };

  function deleteItem() {
    const formData = new FormData();
    formData.set("studySetId", String(studySetId));
    formData.set("flashcardId", String(flashcard.id));
    formData.set("intent", "delete");
    startTransition(() => formAction(formData));
    setConfirmingDelete(false);
  }

  return (
    <>
      <form
        ref={formRef}
        action={formAction}
        aria-label={`Item ${number}`}
        data-unsaved={state.values ? "" : undefined}
        className={OPEN_CARD_STYLES}
      >
        <input type="hidden" name="studySetId" value={studySetId} />
        <input type="hidden" name="flashcardId" value={flashcard.id} />
        <input type="hidden" name="intent" value="save" />
        <div className="mb-5 flex items-center gap-4">
          <LogoTile>{number}</LogoTile>
          <h3 className="font-semibold text-slate-950">Edit item</h3>
        </div>
        <ItemFields values={values} images={flashcard.images} />
        <MoreOptions values={values} summary={optionsSummary(flashcard)} />
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <Button
            variant="dangerGhost"
            size="sm"
            disabled={pending}
            onClick={() => setConfirmingDelete(true)}
            className="-ml-3 mr-auto"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Delete
          </Button>
          <ActionFeedback state={state} />
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={requestClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
      {discardModal}
      {confirmingDelete && (
        <ConfirmationModal
          title="Delete this item?"
          description={`“${flashcard.front}” will be deleted together with its photos and everyone’s study progress. This cannot be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          variant="danger"
          onConfirm={deleteItem}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}

const SIDES = [
  {
    side: "front",
    label: "Prompt",
    imageName: "frontImage",
    removeName: "removeFrontImage",
  },
  {
    side: "back",
    label: "Answer",
    imageName: "backImage",
    removeName: "removeBackImage",
  },
] as const;

function ItemFields({
  values,
  images = [],
}: {
  values?: FlashcardFormValues;
  images?: FlashcardImage[];
}) {
  // Enter saves, as in a single-line field; long text wraps on its own.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {SIDES.map(({ side, label, imageName, removeName }) => (
        <div key={side} className="min-w-0">
          <TextareaField
            label={label}
            name={side}
            rows={2}
            autoFocus={side === "front"}
            required
            maxLength={MAX_FLASHCARD_SIDE_LENGTH}
            defaultValue={values?.[side]}
            onKeyDown={handleKeyDown}
          />
          <FlashcardImageField
            label={`${label} photo`}
            name={imageName}
            removeName={removeName}
            image={images.find((image) => image.side === side)}
            text={values?.[side] ?? ""}
          />
        </div>
      ))}
    </div>
  );
}

/** Tells what is filled in while the options are collapsed. */
function optionsSummary({
  acceptedAnswers,
  wrongAnswers,
  explanation,
}: EditableFlashcard) {
  const accepted = acceptedAnswers.length;
  const wrong = wrongAnswers.length;

  return [
    accepted > 0 &&
      `${accepted} other correct ${countNoun(accepted, "answer", "answers")}`,
    wrong > 0 && `${wrong} wrong ${countNoun(wrong, "answer", "answers")}`,
    explanation && "explanation",
  ]
    .filter(Boolean)
    .join(", ");
}

function MoreOptions({
  values,
  summary,
}: {
  values?: FlashcardFormValues;
  summary?: string;
}) {
  return (
    <details className="group mt-2">
      <summary className="-ml-1 inline-flex cursor-pointer list-none flex-wrap items-center gap-1.5 rounded-lg p-1 text-xs font-semibold text-slate-500 transition hover:text-violet-800 focus-visible:outline-2 focus-visible:outline-violet-700 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-3.5 transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        More options
        {summary && <span className="font-normal">({summary})</span>}
      </summary>
      <div className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <TextareaField
          label="Other correct answers, one per line"
          name="acceptedAnswers"
          rows={2}
          defaultValue={values?.acceptedAnswers}
        />
        <TextareaField
          label="Wrong answers for a quiz, one per line"
          name="wrongAnswers"
          rows={2}
          defaultValue={values?.wrongAnswers}
        />
        <TextareaField
          label="Explanation, shown after answering"
          name="explanation"
          rows={2}
          maxLength={MAX_EXPLANATION_LENGTH}
          defaultValue={values?.explanation}
          className="sm:col-span-2"
        />
      </div>
    </details>
  );
}

function ActionFeedback({ state }: { state: StudySetActionState }) {
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-rose-700">
        {state.error}
      </p>
    );
  }

  if (state.message) {
    return (
      <p
        role="status"
        className="inline-flex items-center gap-1.5 text-sm text-emerald-700"
      >
        <Check aria-hidden="true" className="size-4" />
        {state.message}
      </p>
    );
  }

  return null;
}
