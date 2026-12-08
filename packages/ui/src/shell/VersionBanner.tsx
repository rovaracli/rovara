import { Group, Paper, Text } from "@mantine/core";
import { useEffect, useState } from "react";
import { useAppHost } from "../host.js";
import { Button } from "../design/Button.js";
import { MantineAppearance } from "../design/MantineAppearance.js";
import { appIsStale, markAppStale, onAppStale } from "../realtime/client.js";
/** How often a page asks the server which build it serves now. */
export const VERSION_CHECK_MS = 5 * 60_000;
/** A page asks the first time after this much random delay, so tabs opened together do not ask together. */
export const VERSION_CHECK_JITTER_MS = 30_000;
/**
 * A page left open for days keeps the build it loaded. Every few minutes it asks the server's small `/app/version` answer; when the build differs, the page stops reading on a timer
 * (`appIsStale`, see realtime/client.ts) and says so. Nothing is reloaded for the person: they may be in the middle of a task.
 */
export function VersionBanner() {
 const host = useAppHost(), [stale, setStale] = useState(() => appIsStale(host));
 useEffect(() => {
  const check = host.newerAppAvailable;
  if (check === undefined) return;
  const unlisten = onAppStale(host, () => { setStale(true); });
  let interval: ReturnType<typeof setInterval> | undefined, closed = false;
  const first = setTimeout(() => { if (!hidden()) void ask();interval = setInterval(() => { if (!hidden()) void ask(); }, VERSION_CHECK_MS); }, Math.floor(Math.random() * VERSION_CHECK_JITTER_MS));
  const stop = () => { clearTimeout(first);clearInterval(interval);if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible); };
  const ask = async () => { if (closed || appIsStale(host)) return;try { if (await check()) { markAppStale(host);stop(); } } catch { /* never a reason to stop the page */ } };
  // A hidden tab asks nothing; it asks once when it is shown again.
  const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
  function onVisible() { if (!hidden()) void ask(); }
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
  return () => { closed = true;stop();unlisten(); };
 }, [host]);
 if (!stale) return null;
 return <MantineAppearance><Paper role="status" withBorder shadow="md" p="sm" style={{ position: "fixed", insetInline: "var(--rv-space-4, 16px)", bottom: "var(--rv-space-4, 16px)", zIndex: 50, maxWidth: 440, marginInlineStart: "auto" }}><Group justify="space-between" wrap="nowrap" gap="md"><Text size="sm">A new version is available. Reload to update.</Text><Button variant="primary" onClick={() => { host.navigate(host.currentPath()); }}>Reload</Button></Group></Paper></MantineAppearance>;
}
