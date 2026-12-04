import type { EVIDENCE_LEVELS, EVIDENCE_RESULTS } from "./evidence.js";
import { type EvidencePackRead, type EvidencePackV2, type EvidencePackV2Read, type NewerEvidence } from "./evidence.js";
import { type RovaraProblemFacts } from "./rovara-problem.js";
/** The last line of the compact form: where the checks, the dependencies and the not-tested list are. */
export declare const EVIDENCE_COMPACT_POINTER = "Checks, dependencies and what was not tested: open in Rovara";
export declare const EVIDENCE_RENDER_LIMITS: {
    readonly lineMax: 300;
    readonly bulletMax: 200;
    readonly textMax: 9000;
    readonly checksListed: 12;
    readonly dependenciesListed: 8;
    readonly notTestedListed: 10;
    readonly measuresListed: 3;
    readonly failureCausesListed: 10;
};
/** The result axis, in words (the v1 axis kept). */
export declare const EVIDENCE_RESULT_WORDS: Record<(typeof EVIDENCE_RESULTS)[number], string>;
/** The five levels, in words. Never better than the weakest required stage (the writer's rule; the renderer only prints the level it is given). */
export declare const EVIDENCE_LEVEL_WORDS: Record<(typeof EVIDENCE_LEVELS)[number], string>;
/** Where the checks ran (O26, O44). */
export declare const EVIDENCE_PRODUCER_WORDS: {
    readonly developer_machine: "Ran on a developer machine";
    readonly sealed: "Checked in a sealed round";
    readonly sandbox: "Checked in the agent's sandbox (not sealed)";
    readonly imported: "Imported from your CI (not run by Rovara)";
};
/** Slots other lanes fill: the time-target line (TE-D9) and the "Rovara problem" line (TE-B8). Each is shown only when it is present and not blank. */
export interface EvidenceRenderOptions {
    questionLimit?: 10 | 5 | 2 | 0 | undefined;
    timeTargetLine?: string | undefined;
    rovaraProblemLine?: string | undefined;
    /**
     * TE-B8 (O22): the fault behind a "Rovara problem" hold, as facts. The renderer makes the line from the words table (`rovara-problem.ts`: cause, what was tried, the next step by what is live today) and gives the person's action
     * as `rovaraProblemButton`. It wins over `rovaraProblemLine`. The caller (behind the company gate `honestCi`) gives it only when a fault of Rovara's own holds the pull request.
     */
    rovaraProblem?: RovaraProblemFacts | undefined;
    /** What `readEvidencePack` reported, for the "newer evidence" line. */
    newer?: NewerEvidence | undefined;
    /**
     * The short form a pull request description falls back to when it has no room (TE-A2b): the first line, where the checks ran, the flags and the "tests may be weaker" lines, and a pointer to Rovara for the rest. The
     * words that warn a reviewer are never left out, and the form is bounded by those lists, not by the pack.
     */
    compact?: boolean | undefined;
}
export interface EvidenceRendering {
    /** The line a pull request or a check summary leads with. */
    firstLine: string;
    /** Where the checks ran; follows AI checks when recorded. */
    producerLine: string;
    /** Everything after the first line. */
    body: string[];
    /** `firstLine` and `body`, one per line. */
    text: string;
    /** The label of the person's action for the "Rovara problem" line (TE-B8); present only when `rovaraProblem` was given. The text has no button: the page and the Check put it. */
    rovaraProblemButton?: string;
}
/** What the first line is made from (TE-B12 shares it with the public summary, so both say the same words for the same facts). */
export interface EvidenceFirstLineFacts {
    result: unknown;
    /** `level.reached`. */
    reached: unknown;
    /** `producer.isolation`. */
    isolation: unknown;
    /** Some check's proof rests on scripted AI replies. */
    scripted: boolean;
    /** The weakest stage's words, already safe to print (they are made inert here too). */
    weakestWords?: string | undefined;
}
/**
 * The first line: never better than where the checks ran. A "real run" claimed by a pack that ran in the sandbox, on a laptop or elsewhere, or whose proof rests on scripted AI replies, is worded as what it was, and a sandbox
 * run says "not sealed".
 */
export declare function evidenceFirstLine(facts: EvidenceFirstLineFacts): string;
/** The first line and the body of a v2 pack. Pure; the same pack and options always give the same text. */
export declare function renderEvidence(input: EvidencePackV2 | EvidencePackV2Read, options?: EvidenceRenderOptions): EvidenceRendering;
/**
 * What to print for whatever `readEvidencePack` gave. A v2 pack is rendered; a v1 pack has no level or producer, so only says it is older (the broker's own v1 lines are unchanged); a later version and a pack that
 * cannot be read say so, and send the reader to Rovara.
 */
export declare function renderEvidenceRead(read: EvidencePackRead, options?: EvidenceRenderOptions): EvidenceRendering;
