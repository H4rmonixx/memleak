"use client";

import { useState } from "react";
import Image from "next/image";
import type { FlashcardImage } from "@/components/dashboard/types";
import { Modal } from "@/components/ui/Modal";

/** A photo that opens in full size when clicked. */
export function FlashcardThumbnail({
  image,
  text,
  size = "small",
  onError,
}: {
  image: FlashcardImage;
  /** Text of the same flashcard side, used to describe the photo. */
  text: string;
  size?: "small" | "large";
  /** The photo could not be loaded. */
  onError?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const url = `/api/flashcard-images/${image.id}`;

  // The images are already resized and need the session cookie, so they are
  // loaded directly instead of through the Next.js image optimizer.
  return (
    <>
      <button
        type="button"
        aria-label={`Enlarge photo: ${text}`}
        onClick={() => setOpen(true)}
        className="max-w-full shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-slate-200 transition hover:border-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
      >
        {size === "small" ? (
          <Image
            src={`${url}?size=thumb`}
            alt=""
            width={48}
            height={48}
            unoptimized
            className="size-12 bg-slate-100 object-cover"
          />
        ) : (
          <Image
            src={url}
            alt=""
            width={image.width}
            height={image.height}
            unoptimized
            loading="eager"
            onError={onError}
            className="h-auto max-h-48 sm:max-h-64 w-auto max-w-full bg-slate-100 object-contain"
          />
        )}
      </button>
      {open && (
        <Modal
          title="Photo preview"
          description={text}
          size="lg"
          closeLabel="Close photo"
          onClose={() => setOpen(false)}
        >
          <Image
            src={url}
            alt={text}
            width={image.width}
            height={image.height}
            unoptimized
            loading="eager"
            className="mx-auto h-auto max-h-[70vh] w-auto max-w-full rounded-lg bg-slate-100 object-contain"
          />
        </Modal>
      )}
    </>
  );
}
