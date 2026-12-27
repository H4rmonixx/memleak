export const SESSION_COOKIE_NAME =
  process.env["NODE_ENV"] === "production"
    ? "__Host-memleak_session"
    : "memleak_session";

const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function isValidSessionToken(token: string | undefined): token is string {
  return token !== undefined && SESSION_TOKEN_PATTERN.test(token);
}
