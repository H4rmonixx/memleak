import { GAMES, type Play } from "@/lib/study/games";

const MAX_SLUG_LENGTH = 30;
// The random code comes last; the title before it is only for people.
const LINK_CODE_PATTERN = /^(?:.*-)?([0-9a-z]{8})$/;

/**
 * "Żółte słówka!" becomes "zolte-slowka"; other alphabets are left out. Long
 * titles are cut after a whole word.
 */
export function slugify(title: string) {
  const slug = title
    .toLowerCase()
    .replaceAll("ł", "l")
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= MAX_SLUG_LENGTH) {
    return slug;
  }

  const lastWordEnd = slug.lastIndexOf("-", MAX_SLUG_LENGTH);
  return slug.slice(0, lastWordEnd > 0 ? lastWordEnd : MAX_SLUG_LENGTH);
}

/** The part of the address with a title and a code: "english-basics-k3f9x2ab". */
export function linkSegment(title: string, linkCode: string) {
  return [slugify(title), linkCode].filter(Boolean).join("-");
}

export function studySetEditPath(studySet: {
  title: string;
  linkCode: string;
}) {
  return `/edit/${linkSegment(studySet.title, studySet.linkCode)}`;
}

/** The code is the session's own; the set is found through the session. */
export function sessionPath(
  setTitle: string,
  linkCode: string,
  { game, direction }: Play,
) {
  const path = `/study/${linkSegment(setTitle, linkCode)}/${GAMES[game].path}`;
  return direction === "forward" ? path : `${path}?direction=${direction}`;
}

/** Reads the code from a part of the address, whatever title precedes it. */
export function parseLinkCode(segment: string) {
  return LINK_CODE_PATTERN.exec(segment)?.[1] ?? null;
}
