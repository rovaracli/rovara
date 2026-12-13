// The one line under the reader's title: how current the wiki is, and what is being updated. Code builds its sentence (`freshness.line`); an older Code gets the same facts counted from the index.
import type { WikiIndexResponse, WikiSetupBuild } from "./types.js";

export interface FreshnessView {
  /** "Up to date as of a1b2c3d (checked today 03:10)" and the like. */
  line: string;
  /** "3 pages updating" while a build or refresh writes pages; absent otherwise. */
  updating: string | undefined;
  /** Why the AI part of upkeep did not run, in Code's words, when it did not. */
  reason: string | undefined;
  /** Some page needs a look (may be out of date, or disputed). */
  attention: number;
}

const plural = (n: number, one: string, many: string) => String(n) + " " + (n === 1 ? one : many);

export function freshnessOf(index: WikiIndexResponse, build: WikiSetupBuild | undefined): FreshnessView {
  const attention = index.pages.filter((page) => page.flagged || page.claims.changed > 0).length;
  let line: string;
  if (index.freshness !== undefined) line = index.freshness.line;
  else {
    const commits = [...new Set(index.pages.flatMap((page) => page.repos.map((revision) => revision.commit.slice(0, 7))))].slice(0, 3).join(", ");
    line = commits === "" ? "No wiki pages yet." : "Written at " + commits + "." + (attention > 0 ? " " + plural(attention, "page", "pages") + " may be out of date." : "");
  }
  const running = build?.status === "running" || index.lastBuild?.state === "running";
  const planned = build?.summary?.pagesPlanned ?? 0, written = build?.summary?.pagesWritten ?? 0;
  const updating = !running ? undefined : planned > written ? plural(planned - written, "page", "pages") + " updating" : "Updating pages";
  const ran = index.freshness?.upkeep.ran;
  return { line, updating, reason: ran === false ? index.freshness?.upkeep.reason : undefined, attention };
}
