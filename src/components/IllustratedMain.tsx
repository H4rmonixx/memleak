import type { ReactNode } from "react";

// Lightens the picture and fades it out at the bottom, so that the page passes
// into the white footer without an edge.
const FADE =
  "linear-gradient(rgb(255 255 255 / 0.45) calc(100% - 16rem), #fff)";

const PICTURES = {
  dashboard: {
    backgroundImage: `${FADE}, url('/dashboard-illustration.svg')`,
    backgroundPosition: "center top",
    backgroundRepeat: "no-repeat",
    backgroundSize: "cover",
  },
  // Some of these pages are very tall, so the picture repeats instead of
  // stretching.
  editor: {
    backgroundImage: `${FADE}, url('/editor-illustration.svg')`,
    backgroundPosition: "center top",
    backgroundRepeat: "repeat-y",
    backgroundSize: "max(100%, 1600px) auto",
  },
};

/** Page content as wide as the site header, on an illustrated background. */
export function IllustratedMain({
  picture = "editor",
  children,
}: {
  picture?: keyof typeof PICTURES;
  children: ReactNode;
}) {
  return (
    // Horizontal padding and width match the site header.
    <main
      className="flex-1 bg-white px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
      style={PICTURES[picture]}
    >
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </main>
  );
}
