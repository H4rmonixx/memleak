import { dayNumber, dayStart, type DayClock } from "@/lib/study/fsrs/day";
import { spreadSeconds } from "@/lib/study/fsrs/fuzz";
import type { Interval } from "@/lib/study/fsrs/scheduler";

const DAY_SECONDS = 86_400;

/**
 * When a card answered now comes back. Whole days end at the start of a day; a
 * step that does not fit in today turns into whole days as well. `seconds` is
 * the time to show on the button, without the random delay.
 */
export function dueAfter(
  interval: Interval,
  now: Date,
  clock: DayClock,
  random: number,
): { dueAt: Date; seconds: number } {
  const today = dayNumber(now, clock);
  const inDays = (days: number) => ({
    dueAt: dayStart(today + days, clock),
    seconds: days * DAY_SECONDS,
  });
  if ("days" in interval) {
    return inDays(interval.days);
  }

  const { seconds } = interval;
  const untilTomorrow = Math.floor(
    (dayStart(today + 1, clock).getTime() - now.getTime()) / 1000,
  );
  if (seconds >= untilTomorrow) {
    return inDays(Math.floor((seconds - untilTomorrow) / DAY_SECONDS) + 1);
  }
  return {
    dueAt: new Date(now.getTime() + spreadSeconds(seconds, random) * 1000),
    seconds,
  };
}
