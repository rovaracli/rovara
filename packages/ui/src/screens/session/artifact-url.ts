/**
 * An artifact's link as the page draws it: Code names an artifact by its app route (`/v1/app/...`), and a plain `<img>`, `<video>` or download link does not pass through the host's request path (which writes
 * `/v1/web/...`, the only prefix Cloud serves), so the link is written that way here, keeping its query. Undefined for anything that is not a Rovara app route on this origin (another origin, a sign-in in the address, a literal or encoded dot segment, an
 * encoded slash or dot, an empty segment): only a Rovara route that stays on this origin is ever followed.
 */
export function artifactUrl(href: string, origin: string): string | undefined {
 try {
  // The raw text is judged too: the URL parser would quietly turn `%2e%2e` into a dot segment and drop it.
  const raw = href.split(/[?#]/u, 1)[0]!;
  if (/[\p{Cc}\p{Cf}\\]|%2e|%2f|%5c/iu.test(raw) || raw.split("/").some(part => part === "." || part === "..")) return undefined;
  const url = new URL(href, origin), parts = url.pathname.split("/");
  if (url.username !== "" || url.password !== "" || url.origin !== new URL(origin).origin || !url.pathname.startsWith("/v1/app/") || /%2e|%2f|%5c/iu.test(url.pathname) || url.pathname.includes("//") || parts.some(part => part === "." || part === "..")) return undefined;
  url.pathname = "/v1/web/" + url.pathname.slice("/v1/app/".length);
  return url.href;
 } catch { return undefined; }
}
