import type { ReactNode } from "react";

/** Page content as wide as the site header, on the illustrated background. */
export function IllustratedMain({ children }: { children: ReactNode }) {
  return (
    // Horizontal padding and width match the site header.
    <main
      className="flex-1 bg-white px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.45)), url('/editor-illustration.svg')",
        backgroundPosition: "center top",
        // Some pages are tall, so the picture repeats instead of stretching.
        backgroundRepeat: "repeat-y",
        backgroundSize: "max(100%, 1600px) auto",
      }}
    >
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </main>
  );
}
