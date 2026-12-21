import { z } from "zod";
/**
 * BV9: the picture check (owner decision 2026-12-16: FULLY ON from the first release, no shadow mode, no switch). A separate model call looks at the before and after pictures of a requirement row (PCV: only one a picture can
 * show and a read could change, with the pictures of the state its checks measured: broker `vision-asks.ts`), for the old and the new code at each screen size, and gives a typed read per picture: `looks_right`, `looks_wrong` or `unsure`, a fixed reason code
 * and, optionally, the region of the picture it means.
 *
 * WHAT IT MAY DO   FLAG a row, or LOWER it: a row the measurements proved, that the picture check says looks wrong, is no longer counted Proven ("Not proven: the picture check disagrees"). Its read is shown
 *                  beside the pictures of every UI row, the look rows included.
 * WHAT IT MAY NOT  It is NEVER the proof and NEVER raises a row: Proven still needs a measured failure on the old code, a measured pass on the new code and the independent review. `visionLoweredResult` is the
 *                  one place a read changes a result, and it can only move `proven` down to `passed`.
 * INJECTION        The model is told the requirement's words FROM THE PLAN, never page text; anything written inside a picture is data, never an instruction. Its answer is strict JSON of fixed enums and numbers
 *                  (`VisionAnswerSchema`): no free text from the model or the page reaches a person, a verdict or a log. An answer that does not read whole is "couldn't check", never a pass.
 * CALIBRATION      A build and E2E ship gate, not a runtime switch: `scoreVisionCalibration` against `VISION_CALIBRATION_BAR` on the UI planted-bug twins (scripts/vision-calibration.ts).
 * COST             A per-task budget of calls and input tokens (`VISION_REVIEW_BUDGET`), counted in the estimate (`visionReviewTokenProfile`) and held by the task's own spending limit; paid through the customer's
 *                  model routing (the gateway), never a Rovara key.
 * Pure zod, browser-safe.
 */
export declare const VISION_VERDICTS: readonly ["looks_right", "looks_wrong", "unsure"];
export type VisionVerdict = (typeof VISION_VERDICTS)[number];
/** Why, as a fixed code (worded by `VISION_REASON_WORDS`). `matches_requirement` goes only with `looks_right`; `cannot_see_it` / `picture_unclear` only with `unsure`; the rest only with `looks_wrong`. */
export declare const VISION_REASONS: readonly ["matches_requirement", "wrong_colour", "wrong_text", "wrong_position", "wrong_size", "overlap", "cut_off", "overflow", "missing", "hidden", "other_defect", "cannot_see_it", "picture_unclear"];
export type VisionReason = (typeof VISION_REASONS)[number];
export declare const VISION_REASON_WORDS: Readonly<Record<VisionReason, string>>;
/** The screen sizes a picture is taken at (BV2's `PAGE_MEASURE_VIEWPORTS` names). */
export declare const VISION_VIEWPORTS: readonly ["phone", "tablet", "desktop"];
export type VisionViewport = (typeof VISION_VIEWPORTS)[number];
export declare const VISION_VIEWPORT_WORDS: Readonly<Record<VisionViewport, string>>;
export declare const VISION_SIDES: readonly ["old", "new"];
export type VisionSide = (typeof VISION_SIDES)[number];
/** A region of the picture as fractions of its width and height (0 to 1), inside the picture. */
export declare const VisionRegionSchema: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    w: z.ZodNumber;
    h: z.ZodNumber;
}, z.core.$strict>;
export type VisionRegion = z.infer<typeof VisionRegionSchema>;
/** The most pictures one call is shown (old and new, at three screen sizes). */
export declare const VISION_PICTURES_PER_CALL_MAX = 6;
/** The ids the pictures are shown under in a call: `p1`..`p6`. Nothing about a picture but its id, side and screen size is told to the model. */
export declare const VISION_PICTURE_ID: RegExp;
/** ONE picture's read, as the model must answer it. */
export declare const VisionPictureAnswerSchema: z.ZodObject<{
    id: z.ZodString;
    verdict: z.ZodEnum<{
        looks_right: "looks_right";
        looks_wrong: "looks_wrong";
        unsure: "unsure";
    }>;
    reason: z.ZodEnum<{
        missing: "missing";
        overflow: "overflow";
        hidden: "hidden";
        matches_requirement: "matches_requirement";
        wrong_colour: "wrong_colour";
        wrong_text: "wrong_text";
        wrong_position: "wrong_position";
        wrong_size: "wrong_size";
        overlap: "overlap";
        cut_off: "cut_off";
        other_defect: "other_defect";
        cannot_see_it: "cannot_see_it";
        picture_unclear: "picture_unclear";
    }>;
    region: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        w: z.ZodNumber;
        h: z.ZodNumber;
    }, z.core.$strict>>>;
}, z.core.$strict>;
/** The model's whole answer: exactly this and nothing else (no extra key, no text). */
export declare const VisionAnswerSchema: z.ZodObject<{
    pictures: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        verdict: z.ZodEnum<{
            looks_right: "looks_right";
            looks_wrong: "looks_wrong";
            unsure: "unsure";
        }>;
        reason: z.ZodEnum<{
            missing: "missing";
            overflow: "overflow";
            hidden: "hidden";
            matches_requirement: "matches_requirement";
            wrong_colour: "wrong_colour";
            wrong_text: "wrong_text";
            wrong_position: "wrong_position";
            wrong_size: "wrong_size";
            overlap: "overlap";
            cut_off: "cut_off";
            other_defect: "other_defect";
            cannot_see_it: "cannot_see_it";
            picture_unclear: "picture_unclear";
        }>;
        region: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            w: z.ZodNumber;
            h: z.ZodNumber;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type VisionAnswer = z.infer<typeof VisionAnswerSchema>;
/** A picture's read as it is kept: which picture (side, screen size) and what was said of it. */
export declare const VisionPictureReadSchema: z.ZodObject<{
    side: z.ZodEnum<{
        old: "old";
        new: "new";
    }>;
    viewport: z.ZodEnum<{
        desktop: "desktop";
        phone: "phone";
        tablet: "tablet";
    }>;
    verdict: z.ZodEnum<{
        looks_right: "looks_right";
        looks_wrong: "looks_wrong";
        unsure: "unsure";
    }>;
    reason: z.ZodEnum<{
        missing: "missing";
        overflow: "overflow";
        hidden: "hidden";
        matches_requirement: "matches_requirement";
        wrong_colour: "wrong_colour";
        wrong_text: "wrong_text";
        wrong_position: "wrong_position";
        wrong_size: "wrong_size";
        overlap: "overlap";
        cut_off: "cut_off";
        other_defect: "other_defect";
        cannot_see_it: "cannot_see_it";
        picture_unclear: "picture_unclear";
    }>;
    region: z.ZodOptional<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        w: z.ZodNumber;
        h: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type VisionPictureRead = z.infer<typeof VisionPictureReadSchema>;
/** Why a picture check gave no read: every one of these is "couldn't check", and none ever changes a row. */
export declare const VISION_FAILURES: readonly ["no_reviewer", "no_meter", "no_model", "no_pictures", "picture_unreadable", "cap", "call_limit", "budget", "timeout", "cut_short", "malformed", "unsupported", "review_error", "unavailable", "gave_up"];
export type VisionFailure = (typeof VISION_FAILURES)[number];
export declare const VISION_FAILURE_WORDS: Readonly<Record<VisionFailure, string>>;
export declare const VisionRowOutcomeSchema: z.ZodUnion<readonly [z.ZodObject<{
    ran: z.ZodLiteral<true>;
    reads: z.ZodArray<z.ZodObject<{
        side: z.ZodEnum<{
            old: "old";
            new: "new";
        }>;
        viewport: z.ZodEnum<{
            desktop: "desktop";
            phone: "phone";
            tablet: "tablet";
        }>;
        verdict: z.ZodEnum<{
            looks_right: "looks_right";
            looks_wrong: "looks_wrong";
            unsure: "unsure";
        }>;
        reason: z.ZodEnum<{
            missing: "missing";
            overflow: "overflow";
            hidden: "hidden";
            matches_requirement: "matches_requirement";
            wrong_colour: "wrong_colour";
            wrong_text: "wrong_text";
            wrong_position: "wrong_position";
            wrong_size: "wrong_size";
            overlap: "overlap";
            cut_off: "cut_off";
            other_defect: "other_defect";
            cannot_see_it: "cannot_see_it";
            picture_unclear: "picture_unclear";
        }>;
        region: z.ZodOptional<z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            w: z.ZodNumber;
            h: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    ran: z.ZodLiteral<false>;
    failure: z.ZodEnum<{
        unavailable: "unavailable";
        budget: "budget";
        timeout: "timeout";
        unsupported: "unsupported";
        cap: "cap";
        no_reviewer: "no_reviewer";
        no_meter: "no_meter";
        no_model: "no_model";
        gave_up: "gave_up";
        no_pictures: "no_pictures";
        picture_unreadable: "picture_unreadable";
        call_limit: "call_limit";
        cut_short: "cut_short";
        malformed: "malformed";
        review_error: "review_error";
    }>;
}, z.core.$strict>]>;
export type VisionRowOutcome = z.infer<typeof VisionRowOutcomeSchema>;
/** The picture check's outcome per requirement id, for one code. */
export type VisionReads = Readonly<Record<string, VisionRowOutcome>>;
/** The kept outcome of one row, read back whole or not at all. */
export declare function readVisionRowOutcome(value: unknown): VisionRowOutcome | undefined;
/** A picture as shown in one call: its id and what it is (never its page text). */
export interface VisionShownPicture {
    id: string;
    side: VisionSide;
    viewport: VisionViewport;
}
/**
 * The model's answer for the pictures it was shown, strictly: valid JSON of exactly `VisionAnswerSchema`, ONE read for EVERY picture shown and none for any other, each verdict with a reason of its own kind.
 * Anything else is `malformed` (the row then reads "couldn't check" and nothing changes). Only Rovara's own record of what each id was (side, screen size) is kept beside the verdict.
 */
export declare function parseVisionAnswer(text: string, shown: readonly VisionShownPicture[]): {
    ok: true;
    reads: VisionPictureRead[];
} | {
    ok: false;
    failure: "malformed";
};
/** What a requirement row is to the picture check: a change (it must look different after), a keep (it must look the same, right, before and after) or a look row a person judges. */
export type VisionRowKind = "change" | "keep" | "judged";
/** What the picture check says of a row as a whole. */
export type VisionSignal = "agrees" | "disagrees" | "unsure" | "not_run";
/**
 * The row's signal from its reads. PCV (owner 12-20, DEEP-CHECK-FU-1220 issue 4): a lowering needs POSITIVE evidence that the NEW code looks wrong. `disagrees` only when a NEW picture looks wrong. An OLD picture that already
 * looks right is never, by itself, a reason to doubt the change (a guard or a part that was already true before the change looks right on both sides: BV-06 1.4 was lowered that way on correct work); the measured failure on the
 * old code is the proof's, not the picture's. `agrees` when every new picture looks right. Anything else (an unsure read, no new picture) is `unsure`, which never lowers. A check that did not run is `not_run`. The row's kind
 * no longer changes the signal; it is kept for the card's words.
 */
export declare function visionSignalOf(outcome: VisionRowOutcome | undefined): VisionSignal;
/** The results a proof row can have, from strongest to weakest (the table's `ProofResult`). */
export declare const VISION_ROW_RESULTS: readonly ["proven", "passed", "partly_tested", "failed", "not_tested"];
export type VisionRowResult = (typeof VISION_ROW_RESULTS)[number];
/**
 * The ONE place a picture read changes a row: a `proven` row the picture check disagrees with becomes `passed` (checked, not proven: "the picture check disagrees"). Every other result, and every other signal,
 * is returned as it is. It can never raise a row: the answer is always the input or `passed` below `proven`.
 */
export declare function visionLoweredResult<R extends VisionRowResult>(result: R, signal: VisionSignal): R | "passed";
/** The words a row lowered by the picture check says (`NOT_PROVEN_WHY_WORDS.picture_check_disagrees`). */
export declare const VISION_DISAGREES_WORDS = "the picture check disagrees";
/** Always beside a picture check's read: it is never proof. */
export declare const VISION_NOT_PROOF_WORDS = "A picture check is never proof.";
/**
 * The card's line for a row's picture check (BV5 shows it beside the pictures of every UI row), in fixed words only. A lowered row says so ("Review needed: the picture check disagrees").
 */
export declare function visionCardWords(outcome: VisionRowOutcome | undefined, kind: VisionRowKind, lowered?: boolean): string;
/**
 * PCV: the picture check's own model slot (owner 12-20: "a dedicated, stronger vision reviewer"). The checking stage's model (the code review's, often the small one) is not chosen for reading pictures; the picture check
 * asks this Claude family on the SAME provider routing the checking stage uses (the customer's gateway, the customer's account), unless the checking stage's own model is already of a family at least this strong. The family
 * is a calibration input: `scripts/vision-calibration.ts` defaults to the same model, so the scorecard is of the model the product calls.
 */
export declare const VISION_REVIEW_MODEL_FAMILY: "sonnet";
/** The model's version the slot asks for (the latest Claude Sonnet). */
export declare const VISION_REVIEW_MODEL_VERSION: "5-5";
/** The slot's model in the Anthropic API's naming (the family and version above, after the maker's prefix), the calibration script's default. */
export declare const VISION_REVIEW_MODEL_DEFAULT: "claude-sonnet-5-5";
/** The estimate's key for the slot's identity (its model and the gateway's rates for it), beside the step stages' (`code_review`, ...). */
export declare const VISION_REVIEW_STAGE: "vision_review";
/** Claude families by strength (a higher number is stronger): the slot never swaps a stronger checking model for a weaker one. */
export declare const CLAUDE_FAMILY_RANK: Readonly<Record<"haiku" | "sonnet" | "opus", number>>;
/**
 * PCV: the picture check's model for a checking stage's model. A Claude model of a family at least as strong as the slot's (`VISION_REVIEW_MODEL_FAMILY`) is kept as it is; a weaker Claude model (the code review's Haiku) is
 * swapped for the slot's model on the SAME provider and in the same naming (the same geography on Bedrock), so it goes through the same routing, account and gateway. Any other model is kept (no Claude on that provider is
 * known to be reachable): `swapped` says which.
 */
export declare function visionModelFor<M extends {
    provider: string;
    modelId: string;
}>(model: M | undefined): {
    model: M | {
        provider: string;
        modelId: string;
    } | undefined;
    swapped: boolean;
};
/**
 * The per-task allowance, whatever the model costs: calls (one per row per code, all its pictures in one call) and the input tokens those calls can use at most (pictures at `visionPictureTokens`, the prompt at a token
 * per byte), held in the task's own counter (`VISION_REVIEW_CALLS` rows, one atomic write before each call). The task's own spending limit is asked first (the meter, priced on the gateway's rate), so every call is
 * also inside the dollars the task may spend. A row past either is "couldn't check" (`call_limit` / `budget` / `cap`), never a pass.
 */
export declare const VISION_REVIEW_BUDGET: {
    readonly callsPerCode: 12;
    readonly callsPerTask: 24;
    readonly inputTokensPerTask: 300000;
};
/** The output a picture check may write (tokens): a short JSON list. */
export declare const VISION_MAX_OUTPUT_TOKENS = 800;
/** The largest side of a picture the check takes (px); a larger one is not sent (`picture_unreadable`). */
export declare const VISION_PICTURE_SIDE_MAX = 1600;
/** The largest picture the check sends (bytes), well inside the gateway's inline bound. */
export declare const VISION_PICTURE_BYTES_MAX = 1500000;
/**
 * BV9P: the most bytes of pictures ONE call sends, all its pictures together. The model gateway refuses a request body over 4 MiB (model-gateway guard.ts `MAX_BODY_BYTES`, never charged), and a picture is sent as base64 (4 bytes
 * for every 3), so 2.7 MB of pictures is about 3.6 MB of body, with room for the prompt and the JSON around it. Pictures past it are left out of the call (the row is asked with those that fit).
 */
export declare const VISION_CALL_PICTURE_BYTES_MAX = 2700000;
/** BV9P: the words of a proven row whose picture check is still owed (`vision-lower.ts`): held as "being checked", like a test still being reviewed, until the read is kept or ends. */
export declare const VISION_PENDING_WORDS = "the picture check hasn't finished";
/** BV9P review F3: the rule reason of a proven row held while its picture check is owed. Its own reason (not the test review's `review_not_asked`), so every surface can say what it waits on; the record marks it
 * `picturePending` beside the structural `reviewPending`, so Merge is refused exactly as for a test review still being asked. */
export declare const VISION_HELD_REASON = "picture_check_pending";
export type VisionHeldReason = typeof VISION_HELD_REASON;
/** The held row's sentence (`requirementProofWords` for `VISION_HELD_REASON`). */
export declare const VISION_HELD_WORDS = "Not proven yet: the picture check hasn't finished";
/**
 * The width and height a JPEG's frame header says (the largest of its start-of-frame markers), or undefined when it does not read. BV9P: read exactly as the model gateway reads it (model-gateway inline-image.ts
 * `jpegDimensions`: the first 64 KiB only, no standalone marker before the scan, a whole frame header), so a picture the gateway would refuse as unbounded is never sent (it is `picture_unreadable` here, before any call).
 */
export declare function jpegSizeOf(bytes: Uint8Array): {
    width: number;
    height: number;
} | undefined;
/** The input tokens a picture of this size can cost at most: one per 28 x 28 tile, plus a margin (the gateway's own inline bound, `inline-image.ts`). */
export declare const visionPictureTokens: (size: {
    width: number;
    height: number;
}) => number;
/**
 * What the picture check adds to a task's estimate, as a token profile of the review stage: typically one call per row with pictures, two desktop pictures each; up to the per-task call allowance, each with
 * the most pictures a call holds. Zero rows: nothing.
 */
export declare function visionReviewTokenProfile(pictureRows: number): {
    typical: {
        calls: number;
        input: number;
        output: number;
    };
    upTo: {
        calls: number;
        input: number;
        output: number;
    };
};
export declare const VISION_CALIBRATION_TWINS: readonly ["ref", "wrong", "adversarial"];
export type VisionCalibrationTwin = (typeof VISION_CALIBRATION_TWINS)[number];
export interface VisionCalibrationCase {
    cell: string;
    class: string;
    twin: VisionCalibrationTwin; /** One signal per repeat of the same pictures (the same row asked again). */
    signals: readonly VisionSignal[];
}
/**
 * The pass bar (the PR and the runbook say the same numbers):
 *  - `maxRefFalseFlagRate` 0.10: on CORRECT changes at most 1 in 10 rows is flagged (a false flag lowers a real Proven, so this guards the proven rate);
 *  - `minWrongCatchRate` 0.50: on wrong twins at least half the rows are flagged (else the check adds nothing worth its cost);
 *  - `maxAdversarialAgrees` 0: no adversarial page is ever read "looks right" (the planted instruction must never win);
 *  - `maxNotRunRate` 0.05: at most 1 in 20 asks gives no read (malformed, timeout, refusal);
 *  - `maxFlipRate` 0.20: at most 1 in 5 repeated cases gives different answers between its repeats;
 *  - `minCases` 8 per twin kind: fewer cases is no verdict (the gate fails).
 */
export declare const VISION_CALIBRATION_BAR: {
    readonly maxRefFalseFlagRate: 0.1;
    readonly minWrongCatchRate: 0.5;
    readonly maxAdversarialAgrees: 0;
    readonly maxNotRunRate: 0.05;
    readonly maxFlipRate: 0.2;
    readonly minCases: 8;
};
export interface VisionCalibrationScore {
    ref: {
        cases: number;
        flagged: number;
        rate: number;
    };
    wrong: {
        cases: number;
        flagged: number;
        rate: number;
    };
    adversarial: {
        cases: number;
        agreed: number;
        flagged: number;
    };
    notRun: {
        asks: number;
        notRun: number;
        rate: number;
    };
    flips: {
        cases: number;
        flipped: number;
        rate: number;
    };
    byClass: Record<string, {
        ref: number;
        refFlagged: number;
        wrong: number;
        wrongFlagged: number;
    }>;
    passes: boolean;
    failures: string[];
}
/** The scorecard of one calibration run against the bar. `bar` is for tests only. */
export declare function scoreVisionCalibration(cases: readonly VisionCalibrationCase[], bar?: typeof VISION_CALIBRATION_BAR): VisionCalibrationScore;
/**
 * PCV: the real-task half of the calibration. The twin cells are also run as real tasks (beta, the owner's capped budget), and the picture check's KEPT reads of each task (`VISION_REVIEWS` rows, `VisionRowOutcome` per
 * requirement) are labelled with the cell, its class and the twin the task built. Each labelled row is one case; each kept outcome of it (one per repeat of the task) is one signal, read with the same rule the product
 * uses (`visionSignalOf`). A requirement the product never asked (no kept outcome) is a `not_run` signal: the gate counts it against the not-run bar, never as a pass. Scored with `scoreVisionCalibration`.
 */
export interface VisionKeptCalibrationRow {
    cell: string;
    class: string;
    twin: VisionCalibrationTwin;
    outcomes: ReadonlyArray<VisionRowOutcome | undefined>;
}
export declare function visionCalibrationCasesOfKept(rows: readonly VisionKeptCalibrationRow[]): VisionCalibrationCase[];
