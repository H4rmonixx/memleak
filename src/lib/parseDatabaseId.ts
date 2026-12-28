const DATABASE_ID_PATTERN = /^\d{1,10}$/;
const MAX_DATABASE_ID = 2_147_483_647;

export function parseDatabaseId(value: unknown): number | null {
  if (typeof value !== "string" || !DATABASE_ID_PATTERN.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_DATABASE_ID
    ? id
    : null;
}
