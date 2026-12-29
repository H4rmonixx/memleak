"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { FlashcardThumbnail } from "@/components/dashboard/FlashcardThumbnail";
import type { FlashcardImage } from "@/components/dashboard/types";
import { Button, buttonStyles } from "@/components/ui/Button";
import {
  IMAGE_ACCEPT,
  IMAGE_TOO_LARGE_MESSAGE,
  MAX_IMAGE_BYTES,
  UNSUPPORTED_IMAGE_MESSAGE,
} from "@/lib/images/image-limits";

const IMAGE_NAME_PATTERN = /\.(jpe?g|png|webp|heic|heif)$/i;

type Selection = { name: string; url: string; canPreview: boolean };

export function FlashcardImageField({
  label,
  name,
  removeName,
  image,
  text,
}: {
  label: string;
  name: string;
  /** Name of the field sent when the saved photo should be removed. */
  removeName: string;
  image?: FlashcardImage;
  text: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savedImage = removed ? undefined : image;

  // React resets the form after each save, which also clears the file input.
  useEffect(() => {
    const form = inputRef.current?.form;
    function handleReset() {
      setSelection(null);
      setRemoved(false);
      setError(null);
    }

    form?.addEventListener("reset", handleReset);
    return () => form?.removeEventListener("reset", handleReset);
  }, []);

  useEffect(() => {
    if (selection) {
      return () => URL.revokeObjectURL(selection.url);
    }
  }, [selection]);

  function clearSelection() {
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    setSelection(null);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) {
      setSelection(null);
      return;
    }

    const problem = !IMAGE_NAME_PATTERN.test(file.name)
      ? UNSUPPORTED_IMAGE_MESSAGE
      : file.size > MAX_IMAGE_BYTES
        ? IMAGE_TOO_LARGE_MESSAGE
        : null;
    setError(problem);
    if (problem) {
      clearSelection();
      return;
    }
    setSelection({
      name: file.name,
      url: URL.createObjectURL(file),
      canPreview: true,
    });
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-1">
        {selection?.canPreview ? (
          <Image
            src={selection.url}
            alt={`Selected ${label.toLowerCase()}`}
            width={48}
            height={48}
            unoptimized
            // Only Safari can display HEIC; other browsers show the file name.
            onError={() => setSelection({ ...selection, canPreview: false })}
            className="size-12 rounded-lg border border-violet-300 bg-slate-100 object-cover"
          />
        ) : (
          !selection &&
          savedImage && <FlashcardThumbnail image={savedImage} text={text} />
        )}

        <label
          className={buttonStyles({
            variant: "ghost",
            size: "xs",
            className:
              "relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet-700" +
              // Lines the icon up with the field above.
              (selection?.canPreview || (!selection && savedImage) ? "" : " -ml-3"),
          })}
        >
          <ImagePlus aria-hidden="true" className="size-3.5" />
          {selection || savedImage ? "Replace" : "Add photo"}
          <input
            ref={inputRef}
            type="file"
            name={name}
            accept={IMAGE_ACCEPT}
            aria-label={label}
            onChange={handleChange}
            className="sr-only"
          />
        </label>

        {selection ? (
          <Button variant="ghost" size="xs" onClick={clearSelection}>
            <X aria-hidden="true" className="size-3.5" />
            Undo
          </Button>
        ) : savedImage ? (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setRemoved(true)}
          >
            <X aria-hidden="true" className="size-3.5" />
            Remove
          </Button>
        ) : (
          removed && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setRemoved(false)}
            >
              Keep photo
            </Button>
          )
        )}
      </div>

      {removed && <input type="hidden" name={removeName} value="1" />}
      {selection && (
        <p className="mt-1 break-all text-xs text-slate-500">
          {selection.name} will be added when you save.
        </p>
      )}
      {removed && !selection && (
        <p className="mt-1 text-xs text-slate-500">
          The photo will be removed when you save.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-1 text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
