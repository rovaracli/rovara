import { z } from "zod";
import { type SageMakerFixtureDocument } from "./sagemaker-fixtures.js";
/** What an endpoint with no recording and no approved fixture gets: nothing answers, and the tests that need it are reported as not run, by name, with the reason. Never a stand-in, and never a pass. */
export declare const SAGEMAKER_DEFAULT_WITHOUT_RECORDING: "not_run";
/**
 * The model stand-in is PARKED (owner decision of 2026-11-12). The code that can choose it stays, but while this is true nothing chooses it: not a declared schema, not the company's made-up-answers setting, not a
 * maintainer's choice. A stand-in builds its answers from a schema, so a test that asserts on a value can pass by chance; recorded answers and a named skip are what a run offers instead. Turning this off is a
 * decision, with a new review of the false-green risk, not a setting. Typed as `boolean` so the branch it guards is kept, not removed as dead code.
 */
export declare const SAGEMAKER_STAND_IN_PARKED: boolean;
/**
 * What the SageMaker Runtime front answers, and writes in its request ledger, for a call to an endpoint that has no backing (no recording and no approved fixture). The front keeps this as a fixed contract so the worker
 * can tell "not run" from a failure:
 *   - the call gets HTTP 400, `X-Amzn-Errortype: ValidationError`, and the body `{"Message": "Rovara: no answer for endpoint <name>. No recording or fixture was approved for this endpoint, and the real model was not
 *     run. Nothing was made up. This test was NOT RUN: it did not pass and it did not fail."}`. Match a message on `SAGEMAKER_NO_ANSWER_MESSAGE_PREFIX`;
 *   - the ledger entry for the call (InvokeEndpoint, InvokeEndpointWithResponseStream and InvokeEndpointAsync alike, status 400) carries the marker `SAGEMAKER_NO_ANSWER_MARKER`. Match on `SAGEMAKER_NO_ANSWER_MARKER_PREFIX`,
 *     and key a test's "not run" state on the marker: a status or an error code alone also fits a real validation error;
 *   - the endpoint table shows the endpoint with backing mode `none`, the label "no answer", `faked: false` and a `noAnswer` counter;
 *   - a canned backing that has no rule matching a request is a different case and is unchanged: a ModelError whose marker is "<label>; unmatched".
 */
export declare const SAGEMAKER_NO_ANSWER_MESSAGE_PREFIX = "Rovara: no answer for endpoint ";
export declare const SAGEMAKER_NO_ANSWER_MARKER_PREFIX = "no-answer:";
export declare const SAGEMAKER_NO_ANSWER_MARKER = "no-answer: no recording for this endpoint";
export declare const SAGEMAKER_NO_ANSWER_STATUS = 400;
/** Whether a ledger entry's marker says the call found no answer for its endpoint: the marker, not the status or error code, is what says so. */
export declare const sageMakerLedgerMarkerIsNoAnswer: (marker: unknown) => boolean;
/** The endpoint named in the front's no-answer message, or undefined when the message is not that one (or the name is not an endpoint name). */
export declare function sageMakerNoAnswerEndpoint(message: unknown): string | undefined;
export declare const SAGEMAKER_BACKING_MODES: readonly ["canned", "stand_in", "image"];
export type SageMakerBackingMode = (typeof SAGEMAKER_BACKING_MODES)[number];
export declare const SAGEMAKER_CANNED_ORIGINS: readonly ["recorded", "hand_written"];
export declare const SAGEMAKER_IMAGE_ARCHITECTURES: readonly ["arm64", "x86_64"];
/** SageMaker's endpoint names (its own pattern): 1 to 63 letters, digits and hyphens, starting and ending with a letter or digit. */
export declare const SageMakerEndpointNameSchema: z.ZodString;
/**
 * What a detector saw that says a project uses SageMaker endpoints, as fixed words (never repository text): a Runtime client, a call, the SageMaker Python SDK's names, an endpoint declared in infrastructure code or
 * named in a setting, and the signs of a model the project could serve itself (a `model.tar.gz`, an `inference.py`, an inference image).
 */
export declare const SAGEMAKER_DETECTION_SIGNALS: readonly ["runtime_client", "invoke_call", "predictor", "model_builder", "local_session", "endpoint_in_iac", "endpoint_name_setting", "model_archive", "inference_script", "inference_image"];
export type SageMakerDetectionSignal = (typeof SAGEMAKER_DETECTION_SIGNALS)[number];
/** What a SageMaker endpoint may be asked, and what is spent on it. One place for every number the planner, the front and the evidence read. */
export declare const SAGEMAKER_ENDPOINT_LIMITS: {
    /** Endpoints one plan names. */
    readonly endpoints: 16;
    /** A request or an answer, as SageMaker itself limits them. */
    readonly requestBytes: number;
    readonly replyBytes: number;
    /** SageMaker's own answer time limit for a synchronous call; the function runner's image mode is held to it, not to the engine's 30 seconds. */
    readonly answerSeconds: 60;
    /** The memory a stand-in holds, in MiB. */
    readonly standInMemoryMiB: {
        readonly min: 64;
        readonly max: 128;
    };
    /** The memory an image may ask for, in MiB, and what is left for models in a run: the 3 GiB budget minus Rovara local AWS (512), the name helper (128) and a database (512). */
    readonly imageMemoryMiB: {
        readonly min: 256;
        readonly max: 1920;
    };
    readonly modelMemoryBudgetMiB: 1920;
    /** The largest declared schema (canonical JSON), in bytes. */
    readonly declaredSchemaBytes: 16384;
};
export declare const SageMakerEndpointBackingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"canned">;
    origin: z.ZodEnum<{
        recorded: "recorded";
        hand_written: "hand_written";
    }>;
    fixtureSetRef: z.ZodString;
    recordedOn: z.ZodOptional<z.ZodString>;
    unmatched: z.ZodEnum<{
        fail: "fail";
        made_up: "made_up";
    }>;
}, z.core.$strict>, z.ZodObject<{
    mode: z.ZodLiteral<"stand_in">;
    schema: z.ZodObject<{
        response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strict>;
    memoryMiB: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    mode: z.ZodLiteral<"image">;
    imageId: z.ZodString;
    architecture: z.ZodEnum<{
        arm64: "arm64";
        x86_64: "x86_64";
    }>;
    memoryMiB: z.ZodNumber;
    modelArchiveDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "mode">;
export type SageMakerEndpointBacking = z.infer<typeof SageMakerEndpointBackingSchema>;
/** One endpoint of a plan: its name and what backs it. */
export declare const SageMakerEndpointPlanEntrySchema: z.ZodObject<{
    endpointName: z.ZodString;
    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
        mode: z.ZodLiteral<"canned">;
        origin: z.ZodEnum<{
            recorded: "recorded";
            hand_written: "hand_written";
        }>;
        fixtureSetRef: z.ZodString;
        recordedOn: z.ZodOptional<z.ZodString>;
        unmatched: z.ZodEnum<{
            fail: "fail";
            made_up: "made_up";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        mode: z.ZodLiteral<"stand_in">;
        schema: z.ZodObject<{
            response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
            request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strict>;
        memoryMiB: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        mode: z.ZodLiteral<"image">;
        imageId: z.ZodString;
        architecture: z.ZodEnum<{
            arm64: "arm64";
            x86_64: "x86_64";
        }>;
        memoryMiB: z.ZodNumber;
        modelArchiveDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "mode">;
}, z.core.$strict>;
export type SageMakerEndpointPlanEntry = z.infer<typeof SageMakerEndpointPlanEntrySchema>;
/** The memory one endpoint holds while the run lasts, in MiB (a canned endpoint holds none beyond the front). */
export declare function sageMakerBackingMemoryMiB(backing: SageMakerEndpointBacking): number;
export type SageMakerPlanProblem = "too_many_endpoints" | "duplicate_endpoint" | "over_memory_budget";
export declare const SAGEMAKER_PLAN_PROBLEM_WORDS: Record<SageMakerPlanProblem, string>;
/** What is wrong with a plan's endpoints, in fixed words (an empty list: the plan fits). The planner refuses a plan over the memory cap rather than letting a run fail to start. */
export declare function sageMakerPlanProblems(entries: ReadonlyArray<Pick<SageMakerEndpointPlanEntry, "endpointName" | "backing">>, budgetMiB?: number): SageMakerPlanProblem[];
export declare const SageMakerEndpointPlanSchema: z.ZodArray<z.ZodObject<{
    endpointName: z.ZodString;
    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
        mode: z.ZodLiteral<"canned">;
        origin: z.ZodEnum<{
            recorded: "recorded";
            hand_written: "hand_written";
        }>;
        fixtureSetRef: z.ZodString;
        recordedOn: z.ZodOptional<z.ZodString>;
        unmatched: z.ZodEnum<{
            fail: "fail";
            made_up: "made_up";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        mode: z.ZodLiteral<"stand_in">;
        schema: z.ZodObject<{
            response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
            request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strict>;
        memoryMiB: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        mode: z.ZodLiteral<"image">;
        imageId: z.ZodString;
        architecture: z.ZodEnum<{
            arm64: "arm64";
            x86_64: "x86_64";
        }>;
        memoryMiB: z.ZodNumber;
        modelArchiveDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "mode">;
}, z.core.$strict>>;
/** Whether a backing is a LESS-SAFE choice (a second person approves it): customer code runs (an image), or answers are made up (a set that answers what it has no recording for, and a stand-in, which builds every answer from a schema). */
export declare function sageMakerBackingLessSafe(backing: SageMakerEndpointBacking): boolean;
/** The refusals of a canned backing that does not describe the document it pins. Empty: the backing and the document agree. */
export declare function sageMakerCannedMismatches(backing: Extract<SageMakerEndpointBacking, {
    mode: "canned";
}>, document: SageMakerFixtureDocument): string[];
/**
 * The document the front reads for an endpoint's backing (`PUT /_rovara/sagemaker/endpoints/<name>`). A canned backing sends its fixture document (the caller passes it: the plan holds only its digest); a stand-in is the
 * front's `helper` mode; an image is `image`. The front answers an image endpoint "not available yet" until the function runner is there.
 */
export declare function sageMakerFrontDocument(backing: SageMakerEndpointBacking, fixtures?: SageMakerFixtureDocument): {
    mode: "canned" | "helper" | "image";
} & Record<string, unknown>;
