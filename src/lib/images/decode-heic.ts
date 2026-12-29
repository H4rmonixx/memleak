import path from "node:path";
import { Worker } from "node:worker_threads";

const DECODE_TIMEOUT_MS = 30_000;

export type RawImage = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
};

// Every decode can take hundreds of megabytes, so they run one at a time.
let queue: Promise<unknown> = Promise.resolve();

export function decodeHeic(
  file: Uint8Array,
  maxPixels: number,
): Promise<RawImage> {
  const result = queue.then(() => runWorker(file, maxPixels));
  queue = result.catch(() => undefined);
  return result;
}

function runWorker(file: Uint8Array, maxPixels: number): Promise<RawImage> {
  return new Promise((resolve, reject) => {
    // Loaded from disk at runtime; next.config.ts adds it to the traced files.
    const worker = new Worker(
      /* turbopackIgnore: true */ path.join(
        /* turbopackIgnore: true */ process.cwd(),
        "src/lib/images/heic-worker.mjs",
      ),
      { workerData: { file, maxPixels } },
    );
    const timeout = setTimeout(
      () => finish(() => reject(new Error("HEIC decoding timed out."))),
      DECODE_TIMEOUT_MS,
    );

    function finish(settle: () => void) {
      clearTimeout(timeout);
      settle();
      void worker.terminate();
    }

    worker.once("message", (image: RawImage) => finish(() => resolve(image)));
    worker.once("error", (error) => finish(() => reject(error)));
    worker.once("exit", () =>
      finish(() => reject(new Error("The HEIC decoder stopped."))),
    );
  });
}
