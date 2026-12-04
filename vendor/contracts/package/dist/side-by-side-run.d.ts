import type { ModelEgress, ModelEgressScope } from "./ports/model-egress.js";
import type { ModelEgressFamily } from "./model-egress/schemes.js";
import { type PromptChangeReport } from "./prompt-change.js";
import { type SideBySideHumanCheck, type SideBySideJudgePinRefusal } from "./side-by-side-judge-pin.js";
import { type SideBySideJudge } from "./side-by-side-judge.js";
import { type SideBySideCaseSource, type SideBySideOnDecision, type SideBySidePolicy, type SideBySideSummary } from "./side-by-side.js";
/** The default TOTAL time for one run (source, every product call and every judge call together). */
export declare const SIDE_BY_SIDE_DEFAULT_DEADLINE_MS: number;
/** The answer text of a non-streamed reply in a family's own shape; undefined when there is none or it cannot be read. A hostile reply costs a bounded read. */
export declare function modelOutputText(family: ModelEgressFamily, bytes: Uint8Array): string | undefined;
export interface SideBySideRunInput {
    /** The company this run is for. The case source and the judge must be bound to the same one. */
    readonly company: string;
    /** The port the product key's calls go through (the fake adapter in tests, the laptop or Cloud adapter later). */
    readonly egress: ModelEgress;
    readonly scope: ModelEgressScope;
    readonly source: SideBySideCaseSource;
    readonly judge: SideBySideJudge;
    /** F4's report: it says whether the layer is needed and whether the change is a model change. It is not given to the judge. */
    readonly report: PromptChangeReport;
    readonly policy: SideBySidePolicy;
    /** Seeds the choice of cases (deterministic: the same cases for the same seed). */
    readonly seed: string;
    /**
     * Seeds the A/B order the judge sees. By default a fresh random seed for this run, which nothing outside the run can read. If a caller passes one (a replay, a test), it is a REQUIREMENT on the caller that it comes from a source the
     * agent that wrote the change cannot read, and that it is not the selection seed: an agent that can predict which answer is shown first can write answers for the judge's position instead of for the reader.
     */
    readonly orderSeed?: string | undefined;
    /** When the task started, UTC `YYYY-MM-DDTHH:MM:SSZ`: the judge's pin (and any spot check) must predate it (DECISIONS 170). */
    readonly taskStartedAt: string;
    /** The model family of the product model under test, and of the coding model if one wrote the change: the judge must be from a different family, or be spot-checked against human labels. */
    readonly productModelFamily: string;
    /** REQUIRED: the family of the model that wrote the change. An unknown family needs the human spot check. */
    readonly codingModelFamily: string;
    readonly humanCheck?: SideBySideHumanCheck | undefined;
    /** Cases to compare (data; at most five). */
    readonly maxCases?: number;
    /** Per-task limit on calls through the product key. Default 10. */
    readonly maxProductCalls?: number;
    /** Per-task limit on judge calls (the Rovara source's own limit). Default 10. */
    readonly maxJudgeCalls?: number;
    readonly signal?: AbortSignal;
    /** The TOTAL time the run may take, in milliseconds (source, product calls and judge calls together). Default ten minutes. When it passes, what has not run is "not run" and the run ends. */
    readonly deadlineMs?: number;
}
export type SideBySideRunResult = {
    readonly status: "off";
    readonly reason: Extract<SideBySideOnDecision, {
        on: false;
    }>["reason"];
} | {
    readonly status: "refused";
    readonly reason: "company_mismatch" | "source_unreadable" | "source_too_large" | "time_limit" | "bad_input" | SideBySideJudgePinRefusal;
} | {
    readonly status: "ran";
    readonly summary: SideBySideSummary;
};
export declare function runSideBySide(input: SideBySideRunInput): Promise<SideBySideRunResult>;
