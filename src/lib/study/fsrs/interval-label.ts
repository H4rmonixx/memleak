import { LEARN_AHEAD_SECONDS } from "@/lib/study/fsrs/queue";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const YEAR = 365 * DAY;
const MONTH = YEAR / 12;

function withOneDecimal(value: number) {
  return Math.round(value * 10) / 10;
}

/** A short interval for an answer button, e.g. "10m", "4d" or "1.2mo". */
export function shortInterval(seconds: number) {
  if (seconds < MINUTE) {
    return `${Math.round(seconds)}s`;
  }
  if (seconds < HOUR) {
    return `${Math.round(seconds / MINUTE)}m`;
  }
  if (seconds < DAY) {
    return `${withOneDecimal(seconds / HOUR)}h`;
  }
  if (seconds < MONTH) {
    return `${Math.round(seconds / DAY)}d`;
  }
  return seconds < YEAR
    ? `${withOneDecimal(seconds / MONTH)}mo`
    : `${withOneDecimal(seconds / YEAR)}y`;
}

/** "<" means that the card can come back sooner, when nothing else is left. */
export function answerLabel(seconds: number) {
  return `${seconds < LEARN_AHEAD_SECONDS ? "<" : ""}${shortInterval(seconds)}`;
}
