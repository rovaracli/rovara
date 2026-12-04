import { type ModelEgressFrame } from "./model-egress/frame.js";
import type { ModelEgressFamily } from "./model-egress/schemes.js";
import { type PromptChangeReport } from "./prompt-change.js";
import type { SideBySideJudgeIdentity } from "./side-by-side-judge-pin.js";
export declare const SIDE_BY_SIDE_SCHEMA_VERSION = 1;
/** The id of the check kind in the registry (`check-kinds.ts`). */
export declare const SIDE_BY_SIDE_CHECK_KIND = "prompt_side_by_side";
/** The most cases ever compared (a ceiling; the count asked for is data). */
export declare const SIDE_BY_SIDE_MAX_CASES = 5;
/** The default per-task limit on calls through the product key (two per case, five cases): defence in depth next to the meter's cap. */
export declare const SIDE_BY_SIDE_DEFAULT_CALL_CAP = 10;
/** The most characters of one answer that are kept (and shown to the judge). */
export declare const SIDE_BY_SIDE_OUTPUT_MAX_CHARS = 8000;
/** The most examples a full rendering shows. */
export declare const SIDE_BY_SIDE_EXAMPLES_MAX = 3;
/** The most cases a source may OFFER in one run (not the five compared): over it the run is refused, never silently cut. */
export declare const SIDE_BY_SIDE_OFFER_MAX_ITEMS = 1000;
/** The most bytes of frames (bodies, paths, queries, headers) a source may offer in one run, before any of them is parsed. */
export declare const SIDE_BY_SIDE_OFFER_MAX_BYTES: number;
/** The families whose answers the runner can read (`modelOutputText`): a case of any other family is refused before any call. */
export declare const SIDE_BY_SIDE_FAMILIES: readonly ["gemini", "vertex", "anthropic_messages", "openai_compatible", "cohere"];
/** What the judge concluded, from the NEW prompt's point of view. */
export declare const SIDE_BY_SIDE_VERDICTS: readonly ["same", "better", "worse", "unclear"];
export type SideBySideVerdict = (typeof SIDE_BY_SIDE_VERDICTS)[number];
/** One input, asked of both prompts: a frame for the old prompt and one for the new, both for the `model-egress` port. */
export interface SideBySideCase {
    readonly caseId: string;
    readonly family: ModelEgressFamily;
    readonly old: ModelEgressFrame;
    readonly new: ModelEgressFrame;
}
/**
 * Where the cases come from. Bound to ONE company: a source of company A is never used for company B (the runner refuses it).
 * `eval_set` is built below. `probe_request_store` is the seam for TE-F11's store of probe requests (a reply-set entry with its captured base and head requests): when F11 lands, an adapter over its store implements this and nothing else changes.
 */
export interface SideBySideCaseSource {
    readonly company: string;
    readonly kind: "eval_set" | "probe_request_store";
    cases(): readonly SideBySideCase[] | Promise<readonly SideBySideCase[]>;
}
/** Up to `max` cases (never more than five), chosen by a seeded hash of the case id: the same cases for the same seed whatever order they arrive in. A repeated case id counts once. */
export declare function selectSideBySideCases(cases: readonly SideBySideCase[], options: {
    readonly seed: string;
    readonly max?: number | undefined;
}): SideBySideCase[];
/** Whether what a source offered is within the total limits (number of cases and bytes of frames). Checked BEFORE any frame is parsed or any case id is hashed. */
export declare function sideBySideOfferWithinLimits(cases: readonly SideBySideCase[]): boolean;
export type SideBySideOrder = "old_first" | "new_first";
/** Which answer the judge sees as A: decided by the seed and the case id alone, so it is repeatable and the mapping back is by code. */
export declare function sideBySideOrder(seed: string, caseId: string): SideBySideOrder;
/** The model a frame names: in the path for Gemini and Vertex, in the body for the rest (an Azure deployment is named by the path and is the same on both sides). */
export declare function modelOfFrame(frame: ModelEgressFrame, family: ModelEgressFamily): string | undefined;
export type SideBySidePairingRefusal = "bad_frame" | "different_row" | "different_model";
export interface SideBySidePairing {
    readonly paired: SideBySideCase[];
    readonly refused: ReadonlyArray<{
        readonly caseId: string;
        readonly reason: SideBySidePairingRefusal;
    }>;
}
/**
 * Keeps the cases whose two frames the port would accept and which differ in nothing but the prompt as far as the row and the model go. A case whose sides use different rows or different models is refused, unless the change IS a
 * model change (then the model is the thing under test). Never echoes a frame.
 */
export declare function pairSideBySideCases(cases: readonly SideBySideCase[], options: {
    readonly modelChange: boolean;
}): SideBySidePairing;
export declare const SIDE_BY_SIDE_PRESETS: readonly ["lightweight", "balanced", "careful"];
export type SideBySidePreset = (typeof SIDE_BY_SIDE_PRESETS)[number];
/** The typed input for the project's policy (TE-D1's preset resolver is not built: this is what it will hand in). */
export interface SideBySidePolicy {
    readonly preset: SideBySidePreset;
    readonly aiPilot: boolean;
    readonly optIn: boolean;
}
export type SideBySideOnDecision = {
    readonly on: true;
    readonly reason: "careful" | "ai_pilot" | "opt_in";
} | {
    readonly on: false;
    readonly reason: "no_prompt_change" | "not_enabled";
};
/** On for Careful projects and the AI pilot, opt-in elsewhere, and only when F4 found a prompt-affecting change (an incomplete report counts as one). Anything that is not exactly the right value is off. */
export declare function sideBySideIsOn(report: PromptChangeReport, policy: SideBySidePolicy): SideBySideOnDecision;
/** What happened to one selected case. A case a pairing rule refused is never selected; it is counted. */
export type SideBySideCaseOutcome = {
    readonly caseId: string;
    readonly status: "judged";
    readonly verdict: SideBySideVerdict;
    readonly oldText: string;
    readonly newText: string;
    readonly possiblySteering?: true;
} | {
    readonly caseId: string;
    readonly status: "judge_not_run";
    readonly reason: string;
    readonly oldText: string;
    readonly newText: string;
    readonly possiblySteering?: true;
} | {
    readonly caseId: string;
    readonly status: "not_run";
    readonly side: "old" | "new";
    readonly sentence: string;
} | {
    readonly caseId: string;
    readonly status: "call_failed";
    readonly side: "old" | "new";
    readonly sentence: string;
};
export interface SideBySideCounts {
    readonly planned: number;
    readonly judged: number;
    readonly same: number;
    readonly better: number;
    readonly worse: number;
    readonly unclear: number;
    readonly notRun: number;
    readonly callFailed: number;
    readonly judgeNotRun: number;
    readonly refused: number;
    /** Cases where an answer holds words that could steer the judge (a verdict word, "judge", "verdict" or a case label). The judge still judged them; a person should read them. */
    readonly possiblySteering: number;
}
export interface SideBySideMeter {
    readonly calls: number;
    readonly costMicros: number;
}
/**
 * The result. It has NO trust class and NO proof basis, and says in `evidence` that it does not count toward the proof. The two meters are separate: `product` is the product key's spend (the old and new calls), `rovara` is the
 * judge's (Rovara's own model access). The judge's words are never kept: only the verdict.
 */
export interface SideBySideSummary {
    readonly schemaVersion: typeof SIDE_BY_SIDE_SCHEMA_VERSION;
    readonly evidence: {
        readonly kind: typeof SIDE_BY_SIDE_CHECK_KIND;
        readonly countsTowardProof: false;
    };
    /** The judge, pinned: its model, version, scoring prompt hash, family and why it is independent (DECISIONS 170). */
    readonly judge: SideBySideJudgeIdentity;
    readonly counts: SideBySideCounts;
    readonly cases: readonly SideBySideCaseOutcome[];
    readonly meters: {
        readonly product: SideBySideMeter;
        readonly rovara: SideBySideMeter;
    };
    readonly stoppedBy?: "overrun" | "cap" | "call_limit" | "time_limit";
}
/** One input from the project's eval set (TE-F3 builds the set; this takes only what is needed to ask both prompts). */
export interface EvalSetCase {
    readonly caseId: string;
    readonly input: string;
}
/** A prompt as a call carries it. The prompt text reaches the frames only; nothing downstream of the frames keeps it. */
export interface PromptVariant {
    readonly system: string;
    readonly model: string;
}
/**
 * The cases from the eval set: each input asked of the old prompt and of the new. Both sides use the same row and family; the prompt (and, for a model change, the model) are the only differences. The old and new prompt texts come from the
 * caller (F4's report holds fingerprints, never text).
 */
export declare function evalSetCaseSource(args: {
    readonly company: string;
    readonly cases: readonly EvalSetCase[];
    readonly old: PromptVariant;
    readonly new: PromptVariant;
    readonly row: string;
    readonly family: "gemini" | "openai_compatible" | "anthropic_messages";
}): SideBySideCaseSource;
