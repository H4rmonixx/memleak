// Add protected page prefixes here; protected pages must still verify the session server-side.
export const PROTECTED_ROUTE_PREFIXES = [
  "/dashboard",
  "/sets",
  "/sessions",
] as const;

export function isProtectedRoute(pathname: string) {
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
