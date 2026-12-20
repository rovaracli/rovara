import type { RequirementEvidenceKind } from "./requirement-proof-rule.js";
import { type MergeProofStanding } from "./merge-proof-rules.js";
import { type CheckResult, type ProofLevel, type ProofRequirement, type ProofShownCounts, type ProofShownState, type ProofSummary, type ProofSummaryLine, type ProvenBy } from "./proof-record.js";
/**
 * The four words a person meets on EVERY surface (ONE-PLAN 1210 UX, FABLE-E2E-REVIEW-1211 section 4): Proven (how), Not proven (why), Couldn't check (why), Failed. One spelling: "Couldn't check", never "Could not check". Every internal
 * state maps to one of them (`SHOWN_PROOF_STATE_OF`) and carries its reason as a sentence; the internal codes themselves never change.
 */
export declare const PROOF_SHOWN_WORDS: Readonly<Record<ProofShownState, string>>;
/** DEEP-CHECK 1220 Issue 3: the reason a requirement reads Checking while the check results of its code are not in yet (never "couldn't check": nothing has failed to run). */
export declare const CHECKS_STILL_RUNNING_WORDS = "its checks are still running";
/**
 * The one table from every internal proof state a surface used to say to the four it says now. The keys are the internal codes of the requirement status (`proven`, `not_proven`, `not_checked`), the proof level (`partly_proven`,
 * `could_not_run`), the proof table's result (`passed` = checked, not proven; `partly_tested`; `not_tested`; `failed`), the one rule's result (`checked_not_proven`, `could_not_check`) and a check's result (`fail`, `failing_before`).
 * A check that `pass`ed is not a state of a requirement (it proves nothing alone): the sentence says "ran, but does not prove a requirement" with the reason, under Not proven.
 */
export declare const SHOWN_PROOF_STATE_OF: Readonly<Record<string, ProofShownState>>;
/** The state a person reads for any internal proof state; an unknown one reads Not proven (never a false Proven). */
export declare const shownProofStateOf: (internal: string) => ProofShownState;
/** "Proven", "Not proven: no check covers it", "Couldn't check: the test did not run on the change". The reason is Code's own fixed sentence (a leading state word of its own is dropped, so a word is never said twice). */
export declare function proofShownWords(state: ProofShownState, reason?: string): string;
/** A reason without a state word of its own at its start ("Not proven: no check covers it" is the reason "no check covers it"), or undefined when nothing is left: the row carries the state and the reason apart. */
export declare function proofReasonOf(words: string | undefined): string | undefined;
/** Every state a person can meet, for a surface that lists them. */
export declare const PROOF_SHOWN_ORDER: readonly ProofShownState[];
/** The proof level in the four words (a partly proven task and a task whose checks all ran clean are both Not proven; the reason is the sentence beside it). */
export declare const PROOF_LEVEL_WORDS: Readonly<Record<ProofLevel, string>>;
/** HOW a requirement was proven, in the owner's exact words (2026-12-10). Every surface says one of these beside every "Proven". */
export declare const PROVEN_BY_WORDS: Readonly<Record<ProvenBy, string>>;
/** How one method reads for these requirements: a stand-in sign-in names the service when the requirements agree on one (read from the record's `signIn`), else says "the sign-in service". */
export declare function provenByWordFor(method: ProvenBy, requirements?: readonly (Pick<ProofRequirement, "signIn"> & Partial<Pick<ProofRequirement, "placedPaths" | "placedEdited">>)[]): string;
/**
 * THE one mapping from the kinds of evidence the one rule says proved a requirement (`RequirementProofVerdict.provenBy`) to how it was proven. Every surface that says "Proven: <how>" reads this: the proof table, the proof record, the
 * pull request verdict line, the task page, Slack, Linear and the GitHub check. A test is "test" (or "test, sign-in simulated" when the requirement is about a role); a signed-out page check is "browser check (signed out)"; a browser scenario is
 * signed in or out by the scenario's own session path; a signed-in page check is "signed-in browser check". When several kinds prove it, the WEAKEST label wins (the last of `PROVEN_BY`), never more than every kind behind it shows.
 */
export declare function provenByOfRuleKinds(kinds: readonly RequirementEvidenceKind[], facts?: {
    simulatedSignIn?: boolean | undefined;
    scenarioSignedIn?: boolean | undefined;
    signedInStandIn?: boolean | undefined;
}): ProvenBy;
/** The distinct methods, in the fixed order of `PROVEN_BY` (strongest first), so the same record always reads the same. */
export declare const distinctProvenBy: (methods: Iterable<ProvenBy>) => ProvenBy[];
/** One sentence per method: "Proven: signed-in browser check. Proven: test." (the verdict line's way of saying how, without the check names). */
export declare const provenByWordsOf: (methods: Iterable<ProvenBy>) => string[];
export interface ProofCounts {
    /** All requirements. */
    total: number;
    /** A requirement a passed check, a file read, a picture or a browser assertion covers. */
    proven: number;
    /** A check ran for it and it is not proven (a check failed, or only read files, or a mock stood behind the pass). */
    notProven: number;
    /** No check covers it. */
    notChecked: number;
    /** Requirements no check covers that have a picture attached (a picture is evidence beside a requirement, never its proof). */
    pictureOnly: number;
}
/**
 * The record made consistent, so that no contradiction can be rendered from it: a requirement marked proven with no evidence behind it, or that does not say how it was proven, is not proven ("no check covers it"), and the level is always derived from the requirements and
 * the checks (`proofLevelFor`), never taken from what the record says. A record that was consistent is returned as it is (same object).
 */
export declare function consistentProof(proof: ProofSummary): ProofSummary;
export declare function proofCounts(proof: ProofSummary): ProofCounts;
/** A requirement a picture is attached to and no check asserts: the one sentence every surface says (FABLE-VISUAL-PROOF-1210). A picture is evidence beside a requirement, never what proves it. */
export declare const PICTURE_ONLY_WORDS = "Not proven: no check asserts this. Picture attached.";
/** How many checks ended each way, for the one-line checks summary. */
export declare function checkCounts(proof: ProofSummary): Record<CheckResult, number>;
/**
 * The sentence about the requirements: "Proven: 2 of 2 requirements.", "Not proven: 1 of 3 requirements proven. No check covers 2 requirements.", "Not proven: no check covers 2 requirements." It never says "passed" and
 * never says "proven" with a number that is not the count of proven requirements, because both come from `proofCounts`.
 */
export declare function proofRequirementsSentence(proof: ProofSummary): string;
/**
 * "Still checking: results for 6 of 8 requirements; 4 proven." (`stillCheckingWords`, the one form every surface builds) while any requirement's result is not in yet (`proofShownCounts().checking`); undefined when every result is in. Fixed words and numbers.
 */
export declare function checkingSentence(proof: ProofSummary): string | undefined;
/** The one form of "results are still coming in" (owner wording 12-20): "Still checking: results for 6 of 8 requirements". The sentence, the count line and the safe sentence all build it here. */
export declare const stillCheckingWords: (arrived: number, total: number) => string;
/**
 * The notes beside verdicts that did not change them ("the page check couldn't run: the app did not start"), as one sentence for a one-line surface (Slack, Linear, the GitHub check, the merge box): the distinct notes, the first three, then a count of the rest.
 * Undefined when no requirement carries one. A note never turns a verdict: the requirements sentence beside it still says what is proven.
 */
export declare function proofNotesSentence(proof: ProofSummary): string | undefined;
/** The one-line summary of the checks: "Checks: 4 passed, 1 already failing before this change, 1 failed, 1 couldn't run." Nothing for a record with no check. With no requirement proven, passed checks read "3 checks ran, but none of them proves a requirement." (the requirements sentence beside it says Not proven) */
export declare function proofChecksSentence(proof: ProofSummary): string | undefined;
/**
 * How and by which checks the requirements were proven: "Proven: signed-in browser check - Export CSV button is visible for an admin. Proven: test - pytest unit tests, 2 more." One sentence per method, in the owner's words
 * (`PROVEN_BY_WORDS`), then the labels of the evidence behind the requirements it proved (a picture is evidence beside a requirement, never what proves it). Undefined when nothing is proven or any check failed. The label is data; the caller makes it inert.
 */
export declare function provedByWords(proof: ProofSummary): string | undefined;
/**
 * The proof for a surface everyone in a channel or on a ticket reads (UX lane I): the level and the method, never the names of checks or files. "Proven: 1 of 1 requirement. Proven: file contents read." The requirements
 * sentence, then one sentence per method that proved a requirement (none when any check failed: the requirements sentence already says so). No evidence label, no check count, nothing from the repository.
 */
export declare function proofLineForChannels(proof: ProofSummary): string;
/** The proof in one line, for a list row, a Slack or Linear message and the GitHub check: the requirements sentence, which checks proved them, then the checks sentence when there is one. */
export declare function proofLine(proof: ProofSummary): string;
/** The requirements that are not proven, with the plain reason each carries (data: the caller makes the text inert for where it is shown). */
export declare function unprovenRequirements(proof: ProofSummary): Array<{
    id: string;
    text: string;
    status: "not_proven" | "not_checked";
    why?: string;
}>;
/**
 * The words the merge box puts beside "Ready to merge" (PLAN.md C.8 moment 2): "Proven 2 of 2", or "Not proven: no check covers 2 requirements" and the two choices. One record, one sentence, so "Ready to merge. Everything required is in" can never
 * stand beside "0 of 2 proven".
 */
export declare function mergeBoxProofWords(proof: ProofSummary): {
    sentence: string;
    canAskForChecks: boolean;
};
/** HOW a requirement was proven, short, for after "by" in a count line ("Proven 6 of 8 by test"). The full words stay `PROVEN_BY_WORDS`. */
export declare const PROVEN_BY_SHORT_WORDS: Readonly<Record<ProvenBy, string>>;
/**
 * DEEP-CHECK 1220 Issue 3 (for the compact line): the counts in one line with HOW folded into the proven count, so no bare "Proven: test." stands beside it. "Proven 6 of 8 by test · 2 not proven"; while results are still coming in,
 * "Still checking: results for 6 of 8 requirements · 4 proven by test · 2 not proven". No method is named beside a failed check (nothing is "proven by" anything then). Fixed words and numbers.
 */
export declare function proofCountLine(proof: ProofSummary): string;
/**
 * CW 1220: the counts of a record that belongs to the version a fix round is replacing, said as the earlier version's and not as the task's standing: "Last version: Proven 2 of 6 · 4 couldn't check · building a fix". Fixed words around the
 * counts; the counts themselves are unchanged.
 */
export declare const earlierVersionWords: (line: string) => string;
/** The state a requirement row shows: its own `state` when it carries one, else what its status maps to. A requirement made not proven by `consistentProof` reads Not proven, never Proven. */
export declare const requirementShownState: (requirement: Pick<ProofRequirement, "status" | "state">) => ProofShownState;
/**
 * The four counts a person reads, over EVERY requirement line of the record (`total` is 3 for 1, 1.1 and 2). A requirement with no own state reads from its status; the record is made consistent first, so a "Proven" with no evidence counts
 * as Not proven. The four always add up to `total`.
 */
export declare function proofShownCounts(proof: ProofSummary): ProofShownCounts;
/**
 * The counts Merge reads (DEEP-CHECK 1220 Issue 3): `proofShownCounts` with the requirements still being checked counted as Couldn't check, exactly as they were counted before Checking existed. A result that is not in yet can never
 * make the merge ask less: it asks the same tick (and a pending review refuses Merge on its own flag), so the merge gate does not move.
 */
export declare function proofMergeCounts(proof: ProofSummary): ProofShownCounts;
/**
 * Whether a requirement row does not decide the merge (owner 2026-12-14): an implementation detail its parent's decision left out (the record's structural `implementationDetail`, never the note's words), that reads Not proven or
 * Couldn't check. A row that failed, is proven, or waits on a test review (its own refusal) always decides; so does any row without the flag.
 */
export declare const detailNotDeciding: (requirement: Pick<ProofRequirement, "status" | "state" | "implementationDetail" | "reviewPending">) => boolean;
/**
 * The counts that decide the merge: `proofShownCounts` without the implementation-detail rows that do not decide it (`detailNotDeciding`), and how many those are (`detailsNotProven`). The ONE reading both the merge ask (the card) and
 * the merge standing (the door, the tick, the merge core) take, so they cannot disagree. Every row still reads its own state on the page; only what Merge asks changes.
 */
export declare function mergeDecidingCounts(proof: ProofSummary): ProofShownCounts & {
    detailsNotProven: number;
    detailIds: string[];
};
/** The words that say why a check gave no verdict on the change because it failed the same way before it. */
export declare const ALREADY_FAILING_WORDS = "already failing before this change";
/**
 * What Merge asks of a proof: the requirements that "Couldn't check", the requirements that read "Not proven" (the same tick, owner 2026-12-13) and the failures (requirements that read "Failed" plus the checks that failed: the box says "Not safe to merge yet" for either, so Merge needs a reason for either).
 * In a repo with no CI (`noCi`) Rovara's own checks are the only testing, so a check that couldn't run or was already failing, and that no requirement lists, is named too (`uncheckedChecks`, one line each) and asks the same tick.
 * The one function the task view, the action door and the merge core's own read all use, so none counts differently.
 */
export declare function mergeProofStandingOf(proof: ProofSummary, options?: {
    noCi?: boolean | undefined;
}): MergeProofStanding;
/** How many checks gave no result (could not run, or were already failing before the change): the checks the merge ask table counts as "gave no result". */
export declare function noResultCheckCount(proof: ProofSummary): number;
/**
 * How many requirements wait on the independent review of Rovara's test: a requirement not proven that carries the record's structural flag (`ProofRequirement.reviewPending`, set from the rule's reason `review_not_asked`), so a rewording of the
 * displayed sentence never switches the merge refusal off. A record an older Code wrote has no flag: there the review's own "being asked" sentence, as that Code wrote it, still counts. The fallback can only add a refusal, never remove one.
 */
export declare function reviewPendingCount(proof: ProofSummary): number;
/** BV9W: how many requirements wait only on the review of their browser (measure) checks (`ProofRequirement.measurePending`, never without `reviewPending`): a subset of `reviewPendingCount`, read only for the words. */
export declare function measurePendingCount(proof: ProofSummary): number;
/** BV9P: how many requirements wait only on the picture check (`ProofRequirement.picturePending`, never without `reviewPending`): a subset of `reviewPendingCount`, read only for the words. */
export declare function picturePendingCount(proof: ProofSummary): number;
/** "5 files changed in 2 repositories (+40, -12)", or nothing when the record has no candidate. Fixed words and numbers. */
export declare function proofChangedSentence(proof: Pick<ProofSummary, "candidate">): string | undefined;
/**
 * Why the change is, or is not, safe to merge, in one or two sentences built from the counts and the checks, never from a model. `safe`: every requirement proven and every check gave a verdict that is not a failure: "Safe to merge" never
 * stands beside a tick (Merge asks none then, except in a repo with no CI, where a check that gave no verdict asks one, and that is `check`). `blocked`: a requirement or a check failed (Merge then needs the person's reason). `check`: nothing
 * failed, but something is not proven, could not be checked or gave no verdict, so the person looks first (Merge then needs their yes: one tick for all of it).
 */
export declare function proofSafeSentence(proof: ProofSummary): {
    tone: ProofSummaryLine["tone"];
    sentence: string;
};
/** "1 of 1 behaviour proven (1 implementation detail not proven)": the count the merge card's headline, the pull request description's Proven line and its heading say for `onlyDetailsUnproven`. */
export declare const behavioursProvenWords: (only: {
    proven: number;
    total: number;
    details: number;
}) => string;
/**
 * Whether the only requirements not proven are implementation details that do not decide the merge, and nothing else keeps the pull request from "Ready to merge" (owner 2026-12-14): every other requirement proven, no check failed
 * or gave no result, no test review pending. The ONE test every wording surface takes (the card headline, the summary box, the Check title, `proofRequirementsSentence`, `mergeBoxProofWords`), the same ready reading as `mergeProofStandingOf`. Undefined otherwise.
 */
export declare function onlyDetailsUnproven(proof: ProofSummary): {
    proven: number;
    total: number;
    details: number;
} | undefined;
/** The summary box of a record: counts, what changed (when the record knows) and why it is or is not safe. Pure; the same record always gives the same box. */
export declare function proofSummaryLineOf(proof: ProofSummary): ProofSummaryLine;
