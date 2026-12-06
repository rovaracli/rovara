// What the Now bar's pull request card may say about merging (Batch 1204Y fixes): "Ready to merge" only when the same facts the Merge section reads say so. A draft, a pull request that waits on someone
// else's approval, failing checks, a change after the checks, a reviewer's request for changes, a conflict, held proof, or an answer not read yet each say what holds it instead, in the Merge section's own words.
import type { MergeReadiness } from "../../../api/session-actions.js";
import { APPROVAL_WAIT_WORDS, approvalWaitOf, type PullRow } from "../merge-facts.js";
import { isStillReading } from "../../../text/merge-reading.js";

export type MergeAskKind = "ready" | "draft" | "held" | "approval" | "failing" | "changes" | "conflict" | "changed" | "not_ready" | "checking" | "read_failed" | "unknown" | "merged";
export interface MergeAskWords { kind: MergeAskKind; question: string; /** What holds it, or undefined where the card's own reason applies. */ reason: string | undefined; /** The Merge section's lock line, set for every state that is not ready. */ lock: string | undefined; /** Set only for a ready pull request this person can merge in Rovara (the Merge section's own `mayMerge`): the bar then offers Merge, not GitHub. */ mergeHere?: true }
export interface MergeAskInput {
 /** The task's open pull requests; empty when the task has not been read. */
 pulls: readonly PullRow[];
 /** The task's own merge facts (what Code sent with the task). */
 merge: { ready: boolean; message?: string | undefined } | undefined;
 /** The merge read (GET .../merge), when it was read and may be used. */
 view: MergeReadiness | undefined;
 /** The merge read is still on its way. */
 reading: boolean;
 /** The merge read failed (the Merge section's "couldn't read"): nothing else can be said about the pull request, and Merge stays locked. */
 readFailed?: boolean | undefined;
 /** This page's own Merge press was answered (Code said the pull request is merged) and covers every open pull request, before the task's tracking has recorded it. */
 accepted?: boolean | undefined;
 /** Code's proof-hold words from the card, when it holds the pull request. */
 held: string | undefined;
 /** The Merge section's draft sentence, for a draft that no proof holds. */
 draftReason: (count: number) => string;
}

export const READ_FAILED_QUESTION = "Couldn't read the pull request from GitHub. Merge stays locked.";
/** Ready, and merging is not available in Rovara for this person: the one way to merge is GitHub. */
export const MERGE_READY_QUESTION = "Ready to merge. Merge it on GitHub.";
/** Ready, and this person can merge in Rovara: the Merge section's own headline, with the Merge button in the bar. */
export const MERGE_READY_HERE_QUESTION = "Ready to merge.";
/** The bar's line once the Merge press was answered. */
export const MERGED_QUESTION = "Merged.";
const APPROVAL_LOCK: Readonly<Record<string, string>> = { teammate: "Merge locked until the pull request is approved.", writer: "Merge locked until the pull request is approved.", merger: "Merge locked until a teammate merges." };

export function mergeAskWords(input: MergeAskInput): MergeAskWords {
 const { pulls, merge, view, held } = input;
 const trusted = view?.mayMerge === true, ready = trusted ? view.ready : merge?.ready, message = trusted ? view.message : merge?.message;
 if (pulls.length === 0) return { kind: input.reading ? "checking" : "unknown", question: input.reading ? "Checking whether it can be merged…" : "Open the task to see whether the pull request can be merged.", reason: undefined, lock: undefined };
 // The Merge section gives a moved head and a part-merged task their own lock ahead of "couldn't read", so the bar does too.
 if (input.accepted === true) return { kind: "merged", question: MERGED_QUESTION, reason: undefined, lock: undefined };
 if (input.readFailed === true && !pulls.some(pull => pull.drift)) return { kind: "read_failed", question: READ_FAILED_QUESTION, reason: undefined, lock: undefined };
 const many = pulls.length > 1;
 if (pulls.every(pull => pull.tracked?.draft === true)) {
  return { kind: "draft", question: many ? String(pulls.length) + " pull requests are still drafts." : "The pull request is still a draft.", reason: held === undefined ? input.draftReason(pulls.length) : held.trim() + " Mark it ready on GitHub if you have checked it, or ask for changes.", lock: "Merge locked until the pull request is marked ready for review." };
 }
 if (held !== undefined) return { kind: "held", question: "The proof is held, so the pull request isn't ready to merge.", reason: held.trim(), lock: "Merge locked while the proof is held." };
 if (pulls.some(pull => pull.drift)) return { kind: "changed", question: "The pull request changed after it was checked.", reason: undefined, lock: "Merge locked until Rovara has checked the new head." };
 const failing = pulls.flatMap(pull => pull.tracked?.ci === "failing" ? [pull.tracked] : []);
 if (failing.length > 0) {
  const names = failing.flatMap(tracked => tracked.failingChecks);
  return { kind: "failing", question: "Checks are failing on the pull request.", reason: names.length === 0 ? undefined : "Failed: " + names.join(", ") + ".", lock: "Merge locked until the checks pass." };
 }
 if (pulls.some(pull => pull.tracked?.review === "changes_requested")) return { kind: "changes", question: "A reviewer asked for changes on the pull request.", reason: undefined, lock: "Merge locked until the review is resolved." };
 if (pulls.some(pull => pull.tracked?.branch === "conflicted")) return { kind: "conflict", question: "The pull request conflicts with its base branch.", reason: undefined, lock: "Merge locked until the conflict is resolved." };
 const wait = approvalWaitOf(message);
 if (wait !== undefined) return { kind: "approval", question: APPROVAL_WAIT_WORDS[wait], reason: undefined, lock: APPROVAL_LOCK[wait]! };
 // The merge read is still on its way: the task's own `ready` can't say whether this person merges here or on GitHub yet, so the bar waits for the same read the panel uses instead of saying GitHub and then changing.
 if (ready === true && !trusted && input.reading && view === undefined) return { kind: "checking", question: "Checking whether it can be merged…", reason: undefined, lock: undefined };
 if (ready === true) return trusted ? { kind: "ready", question: MERGE_READY_HERE_QUESTION, reason: undefined, lock: undefined, mergeHere: true } : { kind: "ready", question: MERGE_READY_QUESTION, reason: undefined, lock: undefined };
 if (ready === false) {
  if (isStillReading(message)) return { kind: "checking", question: "Checking whether it can be merged…", reason: undefined, lock: undefined };
  return { kind: "not_ready", question: "Not ready to merge.", reason: message, lock: "Merge locked until the pull request is ready to merge." };
 }
 return input.reading ? { kind: "checking", question: "Checking whether it can be merged…", reason: undefined, lock: undefined } : { kind: "unknown", question: "Open the pull request on GitHub to merge it.", reason: undefined, lock: undefined };
}
