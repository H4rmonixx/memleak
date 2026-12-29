import sharp, { type Sharp } from "sharp";
import { decodeHeic } from "./decode-heic";
import {
  IMAGE_TOO_LARGE_MESSAGE,
  MAX_IMAGE_BYTES,
  UNSUPPORTED_IMAGE_MESSAGE,
} from "./image-limits";

const MAX_PIXELS = 50_000_000;
const FULL_SIZE = 1600;
const THUMBNAIL_SIZE = 160;
const WEBP_QUALITY = 80;
const SHARP_FORMATS = new Set(["jpeg", "png", "webp"]);
const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "mif1", "msf1"]);

/** A problem with the uploaded file; the message is meant for the user. */
export class ImageError extends Error {}

export type ProcessedImage = {
  full: Buffer;
  thumbnail: Buffer;
  width: number;
  height: number;
  byteSize: number;
};

function isHeic(file: Buffer) {
  return (
    file.toString("latin1", 4, 8) === "ftyp" &&
    HEIC_BRANDS.has(file.toString("latin1", 8, 12))
  );
}

/** Opens the file by its content; its name and declared type are not trusted. */
async function openImage(file: Buffer): Promise<Sharp> {
  if (isHeic(file)) {
    // The decoder already applies the rotation stored in the file.
    const { width, height, data } = await decodeHeic(file, MAX_PIXELS);
    return sharp(data, { raw: { width, height, channels: 4 } });
  }

  const image = sharp(file, { limitInputPixels: MAX_PIXELS });
  const { format } = await image.metadata();
  if (!SHARP_FORMATS.has(format)) {
    throw new ImageError(UNSUPPORTED_IMAGE_MESSAGE);
  }
  return image.autoOrient();
}

/** Converts a photo to WebP. Metadata, including the location, is dropped. */
export async function processImage(file: Buffer): Promise<ProcessedImage> {
  if (file.length > MAX_IMAGE_BYTES) {
    throw new ImageError(IMAGE_TOO_LARGE_MESSAGE);
  }

  try {
    const image = await openImage(file);
    const { data: full, info } = await image
      .resize(FULL_SIZE, FULL_SIZE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer({ resolveWithObject: true });
    const thumbnail = await sharp(full)
      .resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    return {
      full,
      thumbnail,
      width: info.width,
      height: info.height,
      byteSize: full.length + thumbnail.length,
    };
  } catch (error) {
    if (error instanceof ImageError) {
      throw error;
    }
    console.error("Could not process an uploaded image.", error);
    throw new ImageError(
      `The photo could not be read. ${UNSUPPORTED_IMAGE_MESSAGE}`,
    );
  }
}
