// The addresses the task page may follow (evidence files, pictures, a view action's `href`): one place, so a picture, a proof row and an action all apply the same rule.
import { useMediaQuery } from "@mantine/hooks";
import { useAppHost } from "../../host.js";
import { isGithubUrl, safeAppPath, safeExternalUrl } from "../../text/links.js";
import { artifactUrl } from "../session/artifact-url.js";

const EVIDENCE = /^evidence:([0-9a-f]{64})$/u;
/**
 * A link the page may follow: a Rovara app route on this origin (evidence files, pictures), Code's `evidence:<sha256>` address of a file the task's evidence route serves (sign-in on every request), or an https
 * address (GitHub, a log). Anything else is not a link.
 */
export function useSafeLink(taskId?: string): (href: string | undefined) => string | undefined {
 const host = useAppHost();
 return href => {
  if (href === undefined || href === "") return undefined;
  const sha = EVIDENCE.exec(href)?.[1];
  if (sha !== undefined) return taskId === undefined ? undefined : artifactUrl(`/v1/app/tasks/${encodeURIComponent(taskId)}/evidence/${sha}`, host.origin);
  return href.startsWith("/") ? artifactUrl(href, host.origin) : safeExternalUrl(href);
 };
}

/**
 * Where a view action's `href` may take the person: a github.com address, or a path of this app on this origin (`/app/...`, `/s/...`). Anything else (another https host, `//host`, `javascript:`, a path outside the app)
 * is refused: the action's button is shown turned off, with no link. Code writes the address, but the page never follows one it did not expect.
 */
export function actionLinkOf(href: string, origin: string): string | undefined {
 if (href.startsWith("/")) {
  if (href.startsWith("//") || !safeAppPath(href)) return undefined;
  try { const url = new URL(href, origin);return url.origin === new URL(origin).origin ? url.href : undefined; } catch { return undefined; }
 }
 return isGithubUrl(href) ? safeExternalUrl(href) : undefined;
}

/** The look of every link and link-button on the task page (`linkProps`), the figures of money and counts (`tabular`) and the thin line between parts (`RULE`): the accent text colour, always underlined, in the surrounding type. */
export const linkProps = { c: "var(--rv-accent-text)", underline: "always", inherit: true } as const;
export const tabular = { fontVariantNumeric: "tabular-nums" } as const;
export const RULE = "1px solid var(--rv-border)";
/** True on a screen up to `px` wide: the page turns to its phone layout at 640 px, and the card and the figures at 900 px. Read in script because a media rule written in a style prop adds a style element to the page. */
export const useBelow = (px: number): boolean => useMediaQuery(`(max-width: ${String(px)}px)`, false, { getInitialValueInEffect: false });
/** `n` equal columns. Mantine's own SimpleGrid writes a style element, which this app's Trusted Types policy refuses. */
export const gridCols = (n: number) => ({ display: "grid", gridTemplateColumns: `repeat(${String(n)}, minmax(0, 1fr))` }) as const;
