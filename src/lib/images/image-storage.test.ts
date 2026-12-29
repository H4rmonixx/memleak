import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { readImage, removeImages, saveImage } from "./image-storage";

test("saves, reads and removes both sizes, only inside the directory", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "memleak-images-"));
  process.env["UPLOADS_DIR"] = directory;

  try {
    const key = await saveImage({
      full: Buffer.from("full"),
      thumbnail: Buffer.from("thumb"),
    });
    assert.equal((await readImage(key, "full"))?.toString(), "full");
    assert.equal((await readImage(key, "thumb"))?.toString(), "thumb");
    await assert.rejects(readImage("../../etc/passwd", "full"));

    await removeImages([key]);
    assert.equal(await readImage(key, "full"), null);
    assert.deepEqual(await readdir(directory), []);
  } finally {
    delete process.env["UPLOADS_DIR"];
    await rm(directory, { recursive: true });
  }
});
