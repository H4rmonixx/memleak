const RETRY_SECONDS = 30;

// Does not use the app's styles and components, so it works whatever is broken.
// The colors and sizes are the same as in src/app/error.tsx.
const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="${RETRY_SECONDS}">
<title>MemLeak is temporarily unavailable</title>
<link rel="icon" href="/icon">
<style>
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #fff; color: #45556c; font: 16px/1.5 "Space Grotesk", system-ui, sans-serif; text-align: center; }
main { max-width: 32rem; padding: 2.5rem 1rem; }
img { width: 4rem; height: 4rem; }
h1 { margin: 2rem 0 0; color: #020618; font-size: 2.25rem; line-height: 1.15; letter-spacing: -0.025em; }
p { margin: 0.75rem 0 2rem; }
a { display: inline-block; padding: 0.625rem 1rem; border-radius: 0.1875rem; background: #7008e7; color: #fff; font-size: 0.875rem; font-weight: 600; text-decoration: none; }
a:hover { background: #5d0ec0; }
a:focus-visible { outline: 2px solid #7008e7; outline-offset: 2px; }
@media (max-width: 40rem) { h1 { font-size: 1.875rem; } }
</style>
</head>
<body>
<main>
<img src="/icon" alt="">
<h1>MemLeak is temporarily unavailable</h1>
<p>We are having technical problems. Your study sets and progress are safe. This page will check again every ${RETRY_SECONDS} seconds.</p>
<a href="">Try again</a>
</main>
</body>
</html>
`;

/**
 * Shown under the address of any page. Browsers and the Next.js router must
 * not keep it: the page can work a moment later.
 */
export function unavailableResponse() {
  return new Response(HTML, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": String(RETRY_SECONDS),
    },
  });
}
