import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { MAX_IMAGE_BYTES } from "./image-limits";
import { ImageError, processImage } from "./process-image";

function createImage(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: "#7c3aed" },
  });
}

test("shrinks a photo, applies its rotation and drops metadata", async () => {
  const file = await createImage(2400, 1200)
    .withExif({ IFD0: { Copyright: "secret" } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  const image = await processImage(file);
  const full = await sharp(image.full).metadata();
  const thumbnail = await sharp(image.thumbnail).metadata();

  assert.deepEqual([image.width, image.height], [800, 1600]);
  assert.deepEqual([full.format, full.width, full.height], ["webp", 800, 1600]);
  assert.equal(full.exif, undefined);
  assert.equal(full.orientation, undefined);
  assert.deepEqual([thumbnail.width, thumbnail.height], [80, 160]);
  assert.equal(image.byteSize, image.full.length + image.thumbnail.length);
});

test("does not enlarge small images", async () => {
  const image = await processImage(await createImage(50, 40).png().toBuffer());
  assert.deepEqual([image.width, image.height], [50, 40]);
});

test("rejects unsupported, damaged and oversized files", async () => {
  const jpeg = await createImage(500, 500).jpeg().toBuffer();
  const files = {
    gif: await createImage(10, 10).gif().toBuffer(),
    svg: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'),
    text: Buffer.from("not an image"),
    damaged: jpeg.subarray(0, 200),
    tooManyPixels: await createImage(9000, 9000).png().toBuffer(),
    fakeHeic: Buffer.from("\0\0\0\x18ftypheic not really a photo", "latin1"),
    tooLarge: Buffer.alloc(MAX_IMAGE_BYTES + 1),
  };

  for (const [name, file] of Object.entries(files)) {
    await assert.rejects(processImage(file), ImageError, name);
  }
});
