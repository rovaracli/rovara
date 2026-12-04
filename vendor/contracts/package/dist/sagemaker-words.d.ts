import type { EvidenceDependencyLabel } from "./evidence.js";
import { type SageMakerBackingMode } from "./sagemaker-endpoint.js";
/** What answered the endpoint, in fixed words. */
export declare const SAGEMAKER_ANSWERED_BY_WORDS: {
    readonly not_run: "not run (no recording of this endpoint's answers; the real model was not run)";
    readonly recorded: "answered by recorded fixtures (faked)";
    readonly hand_written: "answered by hand-written fixtures (faked)";
    readonly stand_in: "answered by a stand-in model (faked; the real model was not run)";
    readonly image: "answered by your model image in the Rovara function runner";
};
export type SageMakerAnsweredBy = keyof typeof SAGEMAKER_ANSWERED_BY_WORDS;
/** The kind of answer a backing gives: a canned set is `recorded` or `hand_written`, the others are their mode. */
export declare function sageMakerAnsweredBy(backing: {
    mode: "canned";
    origin: "recorded" | "hand_written";
} | {
    mode: Exclude<SageMakerBackingMode, "canned">;
}): SageMakerAnsweredBy;
/** Why an endpoint is not run. Fixed words; the endpoint is named by the line that carries them. */
export declare const SAGEMAKER_NOT_RUN_REASONS: readonly ["no_recording", "not_allowed", "could_not_decide"];
export type SageMakerNotRunReason = (typeof SAGEMAKER_NOT_RUN_REASONS)[number];
export declare const SAGEMAKER_NOT_RUN_REASON_WORDS: Record<SageMakerNotRunReason, string>;
/** The named skip of one endpoint: `SageMaker endpoint fraud-scorer: not run (no recording of this endpoint's answers; the real model was not run)`. */
export declare const sageMakerNotRunLine: (endpointName: string, reason?: SageMakerNotRunReason) => string;
export interface SageMakerEvidenceFacts {
    endpointName: string;
    answeredBy: SageMakerAnsweredBy;
    /** `recorded`: the date it was recorded (YYYY-MM-DD). */
    recordedOn?: string | undefined;
    /** The ledger's counts for the endpoint, when the run's record was read. */
    usage?: {
        calls: number;
        unmatched: number;
        madeUp: number;
    } | undefined;
    /** `image`: an x86_64 image on an arm64 host runs under emulation. */
    emulatedArchitecture?: boolean | undefined;
}
/** The evidence line of one SageMaker endpoint: the base words, then what the run adds (when it was recorded, how many calls matched, how many were made up). */
export declare function sageMakerEvidenceLine(facts: SageMakerEvidenceFacts): string;
/** The label the evidence tab shows for an endpoint's dependency row (`EvidenceDependencyLabel`): fixtures are a recorded or hand-written fake, a stand-in is a hand-written fake, an image is the project's own image. */
export declare function sageMakerEvidenceLabel(answeredBy: SageMakerAnsweredBy): EvidenceDependencyLabel;
export type SageMakerCardRisk = "medium" | "high";
export interface SageMakerCardText {
    title: string;
    /** One paragraph: what will answer, and what is not tested. */
    summary: string;
    /** What a person decides, and what each answer means. */
    lines: string[];
    /** `high` when customer code runs or answers are made up, a stand-in's included (a second person approves). */
    risk: SageMakerCardRisk;
}
export declare const SAGEMAKER_CARD_SUMMARY: Record<SageMakerAnsweredBy, string>;
export declare const SAGEMAKER_CARD_NOT_TESTED = "Not tested: SageMaker hosting (instance type, scaling, GPU) and, for fixtures and a stand-in, the real model's behaviour.";
/** The text of the card for one endpoint. Fixed words and the endpoint's name only. `madeUp`: the fixture set answers requests it has no recording for. */
export declare function sageMakerCardText(input: {
    endpointName: string;
    answeredBy: SageMakerAnsweredBy;
    madeUp?: boolean | undefined;
}): SageMakerCardText;
