/** Days of an FSRS session: they start at a set hour in its time zone. */
export type DayClock = {
  timeZone: string;
  /** From 0 to 23; 4 means that a day lasts until 4 a.m. */
  rolloverHour: number;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const formats = new Map<string, Intl.DateTimeFormat>();

function formatOf(timeZone: string) {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formats.set(timeZone, format);
  }
  return format;
}

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value === "") {
    return false;
  }
  try {
    formatOf(value);
    return true;
  } catch {
    return false;
  }
}

/** The local date and time, written as if it were in UTC. */
function localTime(at: number, timeZone: string) {
  const parts: Record<string, number> = {};
  for (const { type, value } of formatOf(timeZone).formatToParts(at)) {
    parts[type] = Number(value);
  }
  return Date.UTC(
    parts["year"]!,
    parts["month"]! - 1,
    parts["day"]!,
    parts["hour"]!,
    parts["minute"]!,
    parts["second"]!,
  );
}

function offsetAt(at: number, timeZone: string) {
  return localTime(at, timeZone) - Math.floor(at / 1000) * 1000;
}

/** The number of the day; consecutive days have consecutive numbers. */
export function dayNumber(at: Date, { timeZone, rolloverHour }: DayClock) {
  return Math.floor(
    (localTime(at.getTime(), timeZone) - rolloverHour * HOUR) / DAY,
  );
}

/** The moment at which the day starts. */
export function dayStart(day: number, { timeZone, rolloverHour }: DayClock) {
  const local = day * DAY + rolloverHour * HOUR;
  // When the clocks change, the offset before and after differs.
  const offsetBefore = offsetAt(local - DAY, timeZone);
  const moments = [offsetBefore, offsetAt(local + DAY, timeZone)]
    .map((offset) => local - offset)
    .filter((moment) => localTime(moment, timeZone) === local);
  // An hour that is skipped starts the day as soon as it is over.
  return new Date(
    moments.length > 0 ? Math.min(...moments) : local - offsetBefore,
  );
}
