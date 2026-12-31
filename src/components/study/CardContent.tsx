"use client";

import { useState, type ReactNode } from "react";
import { FlashcardThumbnail } from "@/components/dashboard/FlashcardThumbnail";
import type { FlashcardImage } from "@/components/dashboard/types";

/** The main text of a card, with a photo next to it. */
export function CardContent({
  text,
  image,
  above,
  below,
}: {
  text: string;
  image: FlashcardImage | null;
  above?: ReactNode;
  below?: ReactNode;
}) {
  const [missingImageId, setMissingImageId] = useState<number | null>(null);
  // A photo deleted during the session leaves only the text.
  const visibleImage = image?.id === missingImageId ? null : image;

  return (
    <div
      className={`w-full transition duration-200 motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 ${
        visibleImage
          ? "grid items-center gap-6 sm:grid-cols-2 sm:gap-10"
          : "max-w-3xl text-center"
      }`}
    >
      <div className="min-w-0">
        {above}
        <p className="text-3xl leading-tight font-bold tracking-tight whitespace-pre-line wrap-anywhere text-slate-950 sm:text-5xl">
          {text}
        </p>
        {below && (
          <div className={`mt-5 max-w-xl ${visibleImage ? "" : "mx-auto"}`}>
            {below}
          </div>
        )}
      </div>
      {visibleImage && (
        <div className="flex sm:justify-end">
          <span className="pointer-events-auto inline-flex max-w-full">
            <FlashcardThumbnail
              key={visibleImage.id}
              image={visibleImage}
              text={text}
              size="large"
              onError={() => setMissingImageId(visibleImage.id)}
            />
          </span>
        </div>
      )}
    </div>
  );
}
