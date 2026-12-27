"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

export function Slider({
  ariaLabel,
  slides,
  autoPlayIntervalMs,
  className = "",
}: {
  ariaLabel: string;
  slides: ReactNode[];
  autoPlayIntervalMs?: number;
  className?: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const activeIndex =
    slides.length > 0 ? selectedIndex % slides.length : 0;

  useEffect(() => {
    if (
      slides.length < 2 ||
      autoPlayIntervalMs === undefined ||
      !Number.isFinite(autoPlayIntervalMs) ||
      autoPlayIntervalMs <= 0 ||
      isHovered
    ) {
      return;
    }

    const timeout = setTimeout(() => {
      setSelectedIndex((currentIndex) => (currentIndex + 1) % slides.length);
    }, autoPlayIntervalMs);

    return () => clearTimeout(timeout);
  }, [activeIndex, autoPlayIntervalMs, isHovered, slides.length]);

  if (slides.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      className={`relative ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="overflow-hidden rounded-xl">
        <div
          className="flex w-full transition-transform duration-500 ease-in-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;

            return (
              <div
                key={index}
                role="group"
                aria-roledescription="slide"
                aria-label={`Slide ${index + 1} of ${slides.length}`}
                aria-hidden={!isActive}
                inert={!isActive}
                className="w-full shrink-0"
              >
                {slide}
              </div>
            );
          })}
        </div>
      </div>

      {slides.length > 1 && (
        <nav
          aria-label="Slide navigation"
          className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-md bg-white/80 px-1.5 py-1 shadow-sm backdrop-blur-sm"
        >
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Show slide ${index + 1}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => setSelectedIndex(index)}
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            >
              <span
                aria-hidden="true"
                className={`size-2 rounded-full transition-colors ${
                  index === activeIndex
                    ? "bg-violet-700"
                    : "bg-slate-400 hover:bg-violet-500"
                }`}
              />
            </button>
          ))}
        </nav>
      )}
    </section>
  );
}
