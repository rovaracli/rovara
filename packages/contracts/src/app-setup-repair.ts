// The words of Code's "setup needs repair" notice and of the paused nightly upkeep that reach a person. The Setup tab's repair card, its "Re-check setup" button and their routes were removed with the tab
// (owner 2026-11-29); what stays is read by the inbox (the softened sentence) and the wiki row (the upkeep pause). Browser-safe: it imports only zod.
import { z } from "zod";

/** Skew (DEC 254zzz447): a Code that has not shipped the "don't block work" change still ends its notice with the OLD sentence. Cloud accepts it and shows the new one. */
export const SETUP_REPAIR_OLD_TAIL = "Rovara cannot build on this project until it is fixed.";
/** What Code's notice ends with once Code ships the change. */
export const SETUP_REPAIR_NEW_TAIL = "Work continues; results may be less reliable until setup is fixed.";
/** The words a person reads for a setup that needs repair: Code's OLD "cannot build" sentence becomes the new "work continues" one; anything else is returned as it came. */
export function softenSetupRepairWords(words: string): string {
  const softened = words.includes(SETUP_REPAIR_OLD_TAIL) ? words.split(SETUP_REPAIR_OLD_TAIL).join(SETUP_REPAIR_NEW_TAIL) : words;
  // Code's notice may end by sending the person to the setup checklist's repair row, which is gone with the Setup tab: the notice's own link opens the project page, so that sentence is left out.
  return softened.replace(/\s*(?:Fix setup on|Open) the setup (?:checklist|page)\.?$/u, "");
}

/** The nightly upkeep pause, in Code's fixed sentences (`UPKEEP_NOTICE_WORDS`), keyed by the reason. */
export const UPKEEP_PAUSE_SENTENCES = Object.freeze({
  no_budget: "Nightly upkeep is paused: no spending limit is set for it. Set one on Spending limits.",
  monthly_limit: "Nightly upkeep is paused: this month's upkeep limit is used up. Raise it on Spending limits, or it resumes next month.",
  cost_too_high: "Nightly upkeep is paused: one refresh is larger than the monthly upkeep limit. Raise it on Spending limits.",
} as const);
export const UpkeepPauseReasonSchema = z.enum(["no_budget", "monthly_limit", "cost_too_high"]);
export type UpkeepPauseReason = z.infer<typeof UpkeepPauseReasonSchema>;
