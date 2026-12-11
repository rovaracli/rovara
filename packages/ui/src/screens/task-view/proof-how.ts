// ONE-PLAN 1210 (owner 2026-12-10, Fable F2): HOW each requirement was proven, in the owner's exact words. Code writes `provenBy` on every proven requirement of the proof record (Code #2062,
// `PROVEN_BY` and `PROVEN_BY_WORDS` in its contracts `proof-record.ts` and `proof-words.ts`); this file MIRRORS those words so the page draws them without computing a verdict. The vendored
// contracts (vendor/contracts) predate #2062, so `provenBy` is not in their types yet: the proof record is read with loose objects, the member arrives intact, and `provenByOf` reads it
// tolerantly (a value this list does not know reads "Proven (this page can't show how; reload for the latest version)", ranked weakest, never a plain "Proven" and never a way it did not name). When Code's #2062 is merged and the vendor tree is updated (`npm run contracts:vendor`), replace this list with an import
// from `@agentx/contracts/web` (`PROVEN_BY`, `PROVEN_BY_WORDS`) and delete the mirror; `tests/web/task-view-proof-how-1210.test.ts` pins the words until then.
import type { ProofRequirement, ProofSummary } from "@agentx/contracts/web";

/** The ways a requirement is proven, strongest first (Code's `PROVEN_BY`, #2062 43a7d1d48). The last is the weakest. */
export const PROVEN_BY = ["browser-signed-in", "browser-signed-out", "test-simulated-sign-in", "test", "file-read"] as const;
export type ProvenBy = (typeof PROVEN_BY)[number];

/** The words of each way, exactly as the owner said them (Code's `PROVEN_BY_WORDS`). */
export const PROVEN_BY_WORDS: Readonly<Record<ProvenBy, string>> = {
 "browser-signed-in": "Proven: signed-in browser check",
 "browser-signed-out": "Proven: browser check (signed out)",
 "test-simulated-sign-in": "Proven: test (sign-in simulated)",
 test: "Proven: test",
 "file-read": "Proven: file contents read",
};

/** A `provenBy` this page does not know: it must not claim a way it cannot name, so it says it cannot show how (a newer Code may have added one). Ranked after every way Code lists, as the weakest. */
export const UNKNOWN_WAY = "unknown" as const;
export type ProvenWay = ProvenBy | typeof UNKNOWN_WAY;
export const UNKNOWN_WAY_WORDS = "Proven (this page can't show how; reload for the latest version)";
const WAYS: readonly ProvenWay[] = [...PROVEN_BY, UNKNOWN_WAY];
export const wordsOfWay = (way: ProvenWay): string => (way === UNKNOWN_WAY ? UNKNOWN_WAY_WORDS : PROVEN_BY_WORDS[way]);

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
export function distinctWays(proof: Pick<ProofSummary, "requirements">): ProvenWay[] {
 const seen = new Set(proof.requirements.filter(item => item.status === "proven").map(provenByOf));
 return WAYS.filter(way => seen.has(way));
}

/** One sentence per way: "Proven: signed-in browser check. Proven: test." Undefined when no proven requirement says how. */
export function howLine(proof: Pick<ProofSummary, "requirements">): string | undefined {
 const ways = distinctWays(proof);
 return ways.length === 0 ? undefined : ways.map(way => (way === UNKNOWN_WAY ? UNKNOWN_WAY_WORDS : `${PROVEN_BY_WORDS[way]}.`)).join(" ");
}

/** Whether any requirement was proven by a browser signed in (the sandbox line is owed beside it). */
export const usedSandboxAccounts = (proof: Pick<ProofSummary, "requirements">): boolean => distinctWays(proof).includes("browser-signed-in");

/**
 * The result cell of one requirement: its word, and the one sentence that goes with it. Proven says HOW (Code's words); a proven requirement from a Code that does not say how reads plain "Proven".
 * Anything not proven (checked and failed, or no check covers it) reads "Not proven"; one with a picture says the picture is evidence beside it, never its proof.
 */
export function requirementResult(requirement: ProofRequirement): { word: string; sentence?: string } {
 if (requirement.status === "proven") {
  const way = provenByOf(requirement);
  return way === undefined ? { word: "Proven" } : { word: wordsOfWay(way) };
 }
 const picture = requirement.evidence.some(item => item.kind === "picture");
 return { word: "Not proven", ...(picture ? { sentence: PICTURE_ONLY_WORDS } : {}) };
}
