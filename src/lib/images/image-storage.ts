import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ProcessedImage } from "./process-image";

// The only module that knows where image files are. To move them to an object
// store, replace the three functions exported below.

export type ImageSize = "full" | "thumb";

const FILE_KEY_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function filePath(fileKey: string, size: ImageSize) {
  if (!FILE_KEY_PATTERN.test(fileKey)) {
    throw new Error("Invalid image file key.");
  }
  return path.join(uploadDirectory(), `${fileKey}-${size}.webp`);
}

function uploadDirectory() {
  return path.resolve(
    /* turbopackIgnore: true */ process.cwd(),
    process.env["UPLOADS_DIR"] || "uploads",
  );
}

export async function saveImage(
  image: Pick<ProcessedImage, "full" | "thumbnail">,
): Promise<string> {
  const fileKey = randomUUID();
  await mkdir(uploadDirectory(), { recursive: true });

  try {
    await writeFile(filePath(fileKey, "full"), image.full, { flag: "wx" });
    await writeFile(filePath(fileKey, "thumb"), image.thumbnail, {
      flag: "wx",
    });
  } catch (error) {
    await removeImages([fileKey]);
    throw error;
  }
  return fileKey;
}

/** Returns null when the file is missing. */
export async function readImage(fileKey: string, size: ImageSize) {
  try {
    return await readFile(filePath(fileKey, size));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

/** Never throws: a leftover file must not fail an already saved change. */
export async function removeImages(fileKeys: readonly string[]) {
  const results = await Promise.allSettled(
    fileKeys.flatMap((fileKey) =>
      (["full", "thumb"] as const).map(async (size) =>
        rm(filePath(fileKey, size), { force: true }),
      ),
    ),
  );
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Could not remove an image file.", result.reason);
    }
  }
}
