import { type VendorFamily } from "./vendor-family.js";
/** The judge's vendor family: the neutral list in vendor-family.ts (moved there unchanged so callers outside this lane need not import it). */
export type SideBySideVendorFamily = VendorFamily;
/** What is fixed about the judge. */
export interface SideBySideJudgePin {
    /** The judge's model name and exact version, as the provider names them. */
    readonly model: string;
    readonly version: string;
    /** The judge's vendor family (`claude` and `anthropic` are one). The model name must belong to it. */
    readonly family: string;
    /** SHA-256 of the scoring prompt: the code's role text together with the serialisation of the judge's input (`sideBySideScoringPromptSha256`). */
    readonly scoringPromptSha256: string;
    /** When the pin was made, UTC, `YYYY-MM-DDTHH:MM:SS[.mmm]Z`. It must be BEFORE the task started. */
    readonly pinnedAt: string;
}
/** A spot check of THIS judge against labels people wrote: it names the judge it checked, and was made after the pin and before the task. */
export interface SideBySideHumanCheck {
    readonly labelSetId: string;
    readonly model: string;
    readonly version: string;
    readonly scoringPromptSha256: string;
    /** Share of the sampled cases where the judge agreed with the people's label, 0 to 1. */
    readonly agreement: number;
    readonly sampleSize: number;
    readonly checkedAt: string;
}
export declare const SIDE_BY_SIDE_SPOT_CHECK_MIN_AGREEMENT = 0.8;
export declare const SIDE_BY_SIDE_SPOT_CHECK_MIN_SAMPLES = 20;
export type SideBySideJudgeIndependence = "different_family" | "spot_checked_against_human_labels";
/** Why a spot check was needed: the judge shares a family with the product or coding model, or one of those families is not known. */
export type SideBySideSpotCheckReason = "same_family" | "family_unknown";
/** The judge as the evidence names it. */
export interface SideBySideJudgeIdentity extends SideBySideJudgePin {
    readonly independence: SideBySideJudgeIndependence;
    /** The vendor families it was compared with (both present for `different_family`). */
    readonly productFamily?: SideBySideVendorFamily;
    readonly codingFamily?: SideBySideVendorFamily;
    readonly spotCheckReason?: SideBySideSpotCheckReason;
    readonly humanCheck?: SideBySideHumanCheck;
}
export type SideBySideJudgePinRefusal = "judge_pin_invalid" | "judge_pinned_after_task" | "judge_same_family_unchecked";
/** The hash a pin must carry: the scoring prompt is the code's role text and the serialisation format of the judge's input, run on a fixed sample. */
export declare const sideBySideScoringPromptSha256: () => string;
/**
 * The judge's identity for the evidence, or the reason the judge may not be used. Refused: a pin with a missing or malformed field, a family that is not on the vendor list or does not match the model's name, or a scoring prompt that is not
 * the code's; a pin made at or after the task started (times may carry milliseconds); a judge in the same family as the product model or the coding model, OR with either family unknown (the coding family is required), with no spot check of
 * THIS judge (same model, version and scoring prompt) made between the pin and the task start, strong and large enough.
 */
export declare function checkSideBySideJudgePin(args: {
    readonly pin: SideBySideJudgePin;
    readonly taskStartedAt: string;
    readonly productModelFamily: string;
    readonly codingModelFamily: string;
    readonly humanCheck?: SideBySideHumanCheck | undefined;
}): {
    readonly ok: true;
    readonly identity: SideBySideJudgeIdentity;
} | {
    readonly ok: false;
    readonly reason: SideBySideJudgePinRefusal;
};
/** Whether an identity (a summary read back from storage, say) is still one `checkSideBySideJudgePin` could have made. The task start is not known here, so the order of the spot check against the pin is the part of the time rule checked. */
export declare function verifySideBySideJudgeIdentity(identity: unknown): identity is SideBySideJudgeIdentity;
/** The sentence the evidence prints about the judge. The identity is checked again here, so a summary that was changed after the run cannot claim an independence it does not have; the names go through the inert-text function. */
export declare function judgeIdentityWords(identity: SideBySideJudgeIdentity): string;
