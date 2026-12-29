// Runs in a worker thread, because decoding HEIC blocks the thread it runs on.
import { parentPort, workerData } from "node:worker_threads";
import decodeHeic from "heic-decode";

const { file, maxPixels } = workerData;
const images = await decodeHeic.all({ buffer: file });

try {
  const [image] = images;
  if (image.width * image.height > maxPixels) {
    throw new Error("The image has too many pixels.");
  }

  const { width, height, data } = await image.decode();
  parentPort.postMessage({ width, height, data }, [data.buffer]);
} finally {
  images.dispose();
}
