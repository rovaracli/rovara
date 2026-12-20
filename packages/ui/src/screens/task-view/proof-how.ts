// ONE-PLAN 1210 (owner 2026-12-10, Fable F2): HOW each requirement was proven, in the owner's exact words, and the four states with their reason (ONE-PLAN 1210 UX). The ways and their words are Code's (`PROVEN_BY`,
// `PROVEN_BY_WORDS` and `provenByWordFor` in the vendored contracts): this file draws them and keeps only what the page itself says. A `provenBy` this page does not know (a newer Code) reads "Proven (this page can't show
// how; reload for the latest version)", ranked weakest, never a plain "Proven" and never a way it did not name. A row says its state and its reason together: Proven (how), Not proven (why), Couldn't check (why), Failed (what failed), Checking (what it waits on).
import { PROOF_SHOWN_WORDS, PROVEN_BY, TEST_REQUIREMENT_WORDS, proofReasonOf, provenByWordFor, type ProofRequirement, type ProofShownState, type ProofSummary, type ProvenBy } from "@agentx/contracts/web";
import { shownStateOf } from "./words.js";

/** A `provenBy` this page does not know: it must not claim a way it cannot name, so it says it cannot show how. Ranked after every way Code lists, as the weakest. */
export const UNKNOWN_WAY = "unknown" as const;
export type ProvenWay = ProvenBy | typeof UNKNOWN_WAY;
export const UNKNOWN_WAY_WORDS = "Proven (this page can't show how; reload for the latest version)";
const WAYS: readonly ProvenWay[] = [...PROVEN_BY, UNKNOWN_WAY];
type Requirements = Pick<ProofSummary, "requirements">;
/** The words of one way, for the requirements that were proven that way (a stand-in sign-in names its service when the records agree). */
export const wordsOfWay = (way: ProvenWay, requirements: readonly ProofRequirement[] = []): string => (way === UNKNOWN_WAY ? UNKNOWN_WAY_WORDS : provenByWordFor(way, requirements.filter(item => provenByOf(item) === way)));

/** The one muted line under a signed-in browser check: whose account signed in, and that the live site was never touched. */
export const SANDBOX_NOTE = "Signed in with accounts Rovara made in its own sandbox. Not your live site.";

/** The sentence beside "Not proven" for a requirement a picture is attached to and no check asserts (Code's `PICTURE_ONLY_WORDS` without its "Not proven:" lead, which the result word already says). */
export const PICTURE_ONLY_WORDS = "No check asserts this. Picture attached.";

/** How a requirement was proven. Undefined when Code did not say at all (an older Code); a value this page does not know is `unknown`, never guessed and never a way it did not name. */
export function provenByOf(requirement: ProofRequirement): ProvenWay | undefined {
 const value = (requirement as unknown as Record<string, unknown>)["provenBy"];
 if (value === undefined || value === null) return undefined;
 return PROVEN_BY.find(way => way === value) ?? UNKNOWN_WAY;
}

/** The distinct ways the proven requirements were proven, strongest first, so the same record always reads the same. */
export function distinctWays(proof: Requirements): ProvenWay[] {
 const seen = new Set(proof.requirements.filter(item => shownStateOf(item) === "proven").map(provenByOf));
 return WAYS.filter(way => seen.has(way));
}

/** One sentence per way: "Proven: signed-in browser check. Proven: test." Undefined when no proven requirement says how. */
export function howLine(proof: Requirements): string | undefined {
 const ways = distinctWays(proof);
 return ways.length === 0 ? undefined : ways.map(way => (way === UNKNOWN_WAY ? UNKNOWN_WAY_WORDS : `${wordsOfWay(way, proof.requirements)}.`)).join(" ");
}

/** Whether any requirement was proven by a browser signed in (the sandbox line is owed beside it): a real sign-in, or a Rovara stand-in for a hosted one. */
export const usedSandboxAccounts = (proof: Requirements): boolean => distinctWays(proof).some(way => way === "browser-signed-in" || way === "browser-signed-in-standin");

/** What a requirement says while Rovara's own test waits for its independent review (Code's "Rovara's test is being reviewed", said as what happens next): on its way, automatic, not a fault. */
export const REVIEW_WAITING_WORDS = "Checking: Rovara's test is waiting for its independent review. This is automatic and takes a few minutes.";
/**
 * An OLDER Code (before the fifth state, Checking) sends a requirement whose test is still being reviewed (Code #2156 `review_not_asked`) as Couldn't check: the work is under way, not a fault and not a gap, so the row says that in its own sentence alone,
 * never behind "Couldn't check:". A newer Code sends such a row as `checking` with the same reason, and the row says "Checking" and the reason (`requirementResult`).
 */
export const isBeingReviewed = (state: ProofShownState, reason: string | undefined): boolean => state === "could_not_check" && proofReasonOf(reason) === TEST_REQUIREMENT_WORDS.review_not_asked;

/**
 * The result cell of one requirement: its state, and the sentence that goes with it.
 * Proven says HOW (Code's words; a proven requirement from a Code that does not say how reads plain "Proven"); Not proven, Couldn't check and Failed carry Code's own reason (an older Code sends none: a Not proven requirement with a
 * picture says the picture is evidence beside it, never its proof, and every other row says its state alone, never a reason made up here).
 */
export function requirementResult(requirement: ProofRequirement): { state: ProofShownState; word: string; sentence?: string } {
 const state = shownStateOf(requirement);
 if (state === "proven") {
  const way = provenByOf(requirement);
  return way === undefined ? { state, word: PROOF_SHOWN_WORDS.proven } : { state, word: wordsOfWay(way, [requirement]) };
 }
 if (isBeingReviewed(state, requirement.reason)) return { state, word: REVIEW_WAITING_WORDS };
 // Checking (Code's fifth state): the result is not in yet. The word and the reason Code sent ("its checks are still running", "Rovara's test is being reviewed"); never "Couldn't check".
 const reason = proofReasonOf(requirement.reason) ?? (state === "not_proven" && requirement.evidence.some(item => item.kind === "picture") ? PICTURE_ONLY_WORDS : undefined);
 return { state, word: PROOF_SHOWN_WORDS[state], ...(reason === undefined ? {} : { sentence: reason }) };
}
