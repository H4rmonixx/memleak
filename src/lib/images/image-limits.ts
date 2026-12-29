export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT =
  "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
export const UNSUPPORTED_IMAGE_MESSAGE =
  "Use a JPEG, PNG, WebP or HEIC photo.";
export const IMAGE_TOO_LARGE_MESSAGE = `The photo must be ${formatMegabytes(MAX_IMAGE_BYTES)} or smaller.`;

export function formatMegabytes(bytes: number) {
  const megabytes = bytes / (1024 * 1024);
  return `${megabytes.toLocaleString("en-US", { maximumFractionDigits: 1 })} MB`;
}
