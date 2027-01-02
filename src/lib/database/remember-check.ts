/**
 * Shares the result of a check between calls: calls within `maxAgeMs` get the
 * last result, and calls during a check wait for that one.
 */
export function rememberCheck(
  check: () => Promise<boolean>,
  maxAgeMs: number,
  now: () => number = () => performance.now(),
) {
  let result = false;
  let checkedAt = -Infinity;
  let running: Promise<boolean> | null = null;

  async function run() {
    result = await check().catch(() => false);
    checkedAt = now();
    running = null;
    return result;
  }

  return (): boolean | Promise<boolean> => {
    if (now() - checkedAt < maxAgeMs) {
      return result;
    }
    running ??= run();
    return running;
  };
}
