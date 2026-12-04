import { z } from "zod";
import { type ArtifactRef, type EvidenceCheckV2, type EvidencePackV2 } from "./evidence.js";
/** The project setting (a row of the policy registry, `POLICY_FIELDS`): `off` today and in every preset; only an explicit `on` runs anything. Its own switch, not browser evidence's. */
export declare const DEVICE_EVIDENCE_SETTING = "device_evidence";
/** Whether a resolved policy turns device evidence on. Fails closed: anything but a `resolved` policy whose own value for the setting is exactly `on` is off. */
export declare function deviceEvidenceOn(policy: unknown): boolean;
/** One screenshot: the pack's own JPEG cap (the same as the e2e capture and browser evidence). */
export declare const DEVICE_EVIDENCE_SCREENSHOT_MAX_BYTES: number;
/** Everything one run keeps, before and after together (plan 4.1). */
export declare const DEVICE_EVIDENCE_TOTAL_MAX_BYTES: number;
/** Flows one run shows, steps in each, and so the steps one run can have. */
export declare const DEVICE_EVIDENCE_FLOWS_MAX = 5;
export declare const DEVICE_EVIDENCE_STEPS_MAX = 6;
export declare const DEVICE_EVIDENCE_RUN_STEPS_MAX: number;
/** Changed files read to pick flows; a longer list is refused whole, never cut. */
export declare const DEVICE_EVIDENCE_CHANGED_FILES_MAX = 2000;
/** Glob-matching work one pick may do (the matcher's own step count); more is refused whole. */
export declare const DEVICE_EVIDENCE_MATCH_STEPS_MAX = 10000000;
/** Flows listed as "not shown"; the rest are counted. */
export declare const DEVICE_EVIDENCE_NOT_SHOWN_MAX = 20;
/**
 * One run, build and device start included, and one step. A device is slower than a page (plan 2.3: an emulator starts in 30 to 90 s cold). Starting values, to be measured in slice 2.
 */
export declare const DEVICE_EVIDENCE_RUN_MS = 600000;
export declare const DEVICE_EVIDENCE_STEP_MS = 30000;
/** A frame the executor will paint and encode: pixels, so at most 8 million (a 1080 x 2400 phone is 2.6 million). */
export declare const DEVICE_EVIDENCE_FRAME_PIXELS_MAX = 8000000;
/** A view tree the plan will scan: nodes, each text field, and all the text together. A longer one is not scanned: the screen is withheld. */
export declare const DEVICE_EVIDENCE_TREE_NODES_MAX = 5000;
export declare const DEVICE_EVIDENCE_TREE_TEXT_MAX = 10000;
export declare const DEVICE_EVIDENCE_TREE_TEXT_TOTAL_MAX = 500000;
/** The painted rectangles of one screen may cover at most this many times the frame (overlaps counted): over it, painting is not bounded and the screen is withheld. */
export declare const DEVICE_EVIDENCE_PAINT_AREA_FACTOR = 4;
export declare const DEVICE_EVIDENCE_RECIPE_FLOWS_MAX = 50;
/** What one step may do before its picture (slice 2: written into a Maestro flow by the executor, never taken from the repository). */
export declare const DEVICE_EVIDENCE_ACTIONS_MAX = 10;
export declare const DEVICE_EVIDENCE_ACTION_TEXT_MAX = 200;
/**
 * One thing a step does, from a short fixed list (the driver turns each into one Maestro command; nothing here is Maestro's own syntax, so a recipe cannot run a script, open a link or reach
 * another app). `text` and `id` are matched exactly as written. `input` types fixture text, so it never holds a real secret: what it types is masked on the picture like any other text.
 */
export declare const DeviceEvidenceActionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    do: z.ZodLiteral<"tap_text">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    do: z.ZodLiteral<"tap_id">;
    id: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    do: z.ZodLiteral<"input">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    do: z.ZodLiteral<"wait_text">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    do: z.ZodLiteral<"wait_id">;
    id: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    do: z.ZodLiteral<"scroll">;
}, z.core.$strict>, z.ZodObject<{
    do: z.ZodLiteral<"back">;
}, z.core.$strict>, z.ZodObject<{
    do: z.ZodLiteral<"hide_keyboard">;
}, z.core.$strict>], "do">;
export type DeviceEvidenceAction = z.infer<typeof DeviceEvidenceActionSchema>;
/** An Android application id (package name): dotted words, at least two. */
export declare const DEVICE_EVIDENCE_APP_ID: RegExp;
export declare const DEVICE_EVIDENCE_MASK_IDS_MAX = 20;
export declare const DEVICE_EVIDENCE_PLATFORMS: readonly ["android", "ios"];
/**
 * How Rovara shows a project's mobile flows: the platform, the project's own build command and the app file it makes, and the flows (a named list of steps, with the repository files that
 * make each one). `maskIds` name extra elements (an Android resource id, an iOS accessibility identifier) to paint over. `fixtureDataOnly` is an admin's choice to show a screen Rovara cannot
 * read a tree for, unmasked, because the app runs on fixture data only. Kept in Rovara's settings, never in the repository. What a step does before its picture is its `actions` (slice 2: the emulator driver writes them as a Maestro flow).
 */
export declare const DeviceEvidenceRecipeSchema: z.ZodObject<{
    platform: z.ZodEnum<{
        android: "android";
        ios: "ios";
    }>;
    buildCommand: z.ZodString;
    appFile: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    appId: z.ZodOptional<z.ZodString>;
    flows: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        files: z.ZodArray<z.ZodString>;
        steps: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                do: z.ZodLiteral<"tap_text">;
                text: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"tap_id">;
                id: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"input">;
                text: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"wait_text">;
                text: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"wait_id">;
                id: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"scroll">;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"back">;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"hide_keyboard">;
            }, z.core.$strict>], "do">>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    maskIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    fixtureDataOnly: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type DeviceEvidenceRecipe = z.infer<typeof DeviceEvidenceRecipeSchema>;
/** Why a run, or one step of it, has no before and after pictures. Fixed words, never an error's own text. */
export declare const DEVICE_EVIDENCE_NOT_RUN_REASONS: readonly ["no_recipe", "no_changed_flow", "changes_unreadable", "too_many_changed_files", "app_did_not_build", "device_did_not_start", "needs_macos", "step_failed", "capture_failed", "over_size_cap", "masked_content", "unreadable_screen", "time_limit", "not_stored"];
export type DeviceEvidenceNotRunReason = (typeof DEVICE_EVIDENCE_NOT_RUN_REASONS)[number];
export declare const DEVICE_EVIDENCE_NOT_RUN_WORDS: Record<DeviceEvidenceNotRunReason, string>;
/** The reasons that need no work from the device: a run that never opened one. */
type PickNotRun = Extract<DeviceEvidenceNotRunReason, "no_recipe" | "no_changed_flow" | "changes_unreadable" | "too_many_changed_files">;
/** Why a changed flow was not run at all. */
export declare const DEVICE_EVIDENCE_NOT_SHOWN_REASONS: readonly ["over_flow_cap"];
export type DeviceEvidenceNotShownReason = (typeof DEVICE_EVIDENCE_NOT_SHOWN_REASONS)[number];
export declare const DEVICE_EVIDENCE_NOT_SHOWN_WORDS: Record<DeviceEvidenceNotShownReason, string>;
/** What the picture was taken on. `fake` is slice 1's test stand-in: never a real run. */
export declare const DEVICE_EVIDENCE_DEVICES: readonly ["fake", "android_emulator", "ios_simulator"];
export type DeviceEvidenceDevice = (typeof DEVICE_EVIDENCE_DEVICES)[number];
/** Where it ran, from the pack's `producer.isolation` (O26: a laptop says so). An iOS simulator never runs in a sandbox. */
export declare const DEVICE_EVIDENCE_ISOLATIONS: readonly ["sandbox", "developer_machine"];
export type DeviceEvidenceIsolation = (typeof DEVICE_EVIDENCE_ISOLATIONS)[number];
export declare const DEVICE_EVIDENCE_DEVICE_WORDS: {
    [D in DeviceEvidenceDevice]: Partial<Record<DeviceEvidenceIsolation, string>>;
};
export declare const DEVICE_EVIDENCE_NOT_PROOF_WORDS = "Visual evidence only: it does not count as change proof.";
export declare const DEVICE_EVIDENCE_CHECK_ID = "device_evidence";
export type DeviceEvidenceFlow = {
    id: string;
    steps: Array<{
        id: string;
        label: string;
        actions?: DeviceEvidenceAction[];
    }>;
};
export type DeviceEvidenceNotShown = {
    flow: string;
    reason: DeviceEvidenceNotShownReason;
};
export type DeviceEvidencePick = {
    status: "picked";
    flows: DeviceEvidenceFlow[];
    notShown: DeviceEvidenceNotShown[];
    moreNotShown: number;
} | {
    status: "not_run";
    reason: PickNotRun;
};
/**
 * The flows a change touches: a flow is picked when a changed file matches one of its globs. Bounded: a list over `DEVICE_EVIDENCE_CHANGED_FILES_MAX` files, or more matching work than
 * `DEVICE_EVIDENCE_MATCH_STEPS_MAX`, is refused whole (never picked from part of the list). At most `DEVICE_EVIDENCE_FLOWS_MAX` flows are taken, in recipe order; the rest are "not shown".
 */
export declare function pickChangedFlows(input: {
    changedFiles: unknown;
    recipe: unknown;
}): DeviceEvidencePick;
/** A rectangle on the screen, in whole pixels, from the top left. */
export type DeviceRect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
declare const ViewTreeSchema: z.ZodObject<{
    width: z.ZodNumber;
    height: z.ZodNumber;
    nodes: z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodString>;
        text: z.ZodOptional<z.ZodString>;
        description: z.ZodOptional<z.ZodString>;
        hint: z.ZodOptional<z.ZodString>;
        secure: z.ZodOptional<z.ZodBoolean>;
        webView: z.ZodOptional<z.ZodBoolean>;
        surface: z.ZodOptional<z.ZodBoolean>;
        bounds: z.ZodOptional<z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DeviceViewTree = z.infer<typeof ViewTreeSchema>;
/** The tree as the runner compares it, or undefined when it is not a valid tree. */
export declare function parseDeviceViewTree(tree: unknown): DeviceViewTree | undefined;
export type DeviceMaskPlan = {
    status: "paint";
    rects: DeviceRect[]; /** true when the screen had no readable text and is shown under the admin's fixture-data choice */
    unmasked?: true;
} | {
    status: "unmasked";
} | {
    status: "withheld";
    reason: Extract<DeviceEvidenceNotRunReason, "masked_content" | "unreadable_screen">;
};
/**
 * What to paint over on a screenshot, from the screen's view tree (plan 4.3): every secure field, every web view, every element the recipe names (`maskIds`), and every element whose text,
 * description or hint matches one of browser evidence's text masks. Text that only reads as a secret across two elements (a label and its value) cannot be painted: the screen is withheld
 * ("masked_content"), and so is a matching element with no usable rectangle. An element wholly off the screen is not in the picture; one partly off is clipped. A screen with no readable
 * tree or no readable text at all, a tree of another size than the frame, or a tree over the caps is withheld ("unreadable_screen"), unless `fixtureDataOnly` is exactly true, which shows a
 * screen with no readable tree or no text unmasked (never a screen with a match it cannot paint). Never throws.
 */
export declare function planDeviceMask(tree: unknown, options: {
    frame: {
        width: number;
        height: number;
    };
    maskIds?: unknown;
    fixtureDataOnly?: unknown;
}): DeviceMaskPlan;
/** The runner's result, with the screenshots' bytes (the verifier writes it, the broker stores the bytes and turns it into an outcome). */
export type DeviceEvidenceShot = {
    sha256: string;
    bytes: Uint8Array;
};
export type DeviceEvidenceStepResult<Shot> = {
    flow: string;
    step: string;
    status: "shown";
    before: Shot;
    after: Shot;
} | {
    flow: string;
    step: string;
    status: "not_run";
    reason: DeviceEvidenceNotRunReason;
};
type RunResult<Shot> = {
    device: DeviceEvidenceDevice;
    isolation: DeviceEvidenceIsolation;
    durationMs: number;
    steps: Array<DeviceEvidenceStepResult<Shot>>;
    notShown: DeviceEvidenceNotShown[];
    moreNotShown: number;
    /** How many shown steps were shown unmasked (an admin's fixture-data choice for a screen Rovara cannot read). */
    unmasked: number;
    /** The whole run did not happen (no step was run). */
    notRun?: DeviceEvidenceNotRunReason;
};
export type DeviceEvidenceCaptured = RunResult<DeviceEvidenceShot>;
/** What the pack and the pull request are written from: the screenshots as stored refs. */
export type DeviceEvidenceOutcome = RunResult<ArtifactRef>;
/** The runner's result checked whole before anything of it is stored: the shape, every shot within the screenshot cap, and all of them within the run's budget. Throws otherwise. */
export declare function checkedDeviceEvidenceCaptured(captured: unknown): DeviceEvidenceCaptured;
/**
 * The evidence-pack check (v2) and its not-tested rows. Always kind `visual` (check-kinds.ts: it never counts toward the change proof), run by Rovara, whatever the device: a picture is not a
 * pass, and a fake device is not a real run. One pair per shown step. A run that showed nothing is `not_run` with no pairs. Throws on an outcome it does not understand.
 */
export declare function deviceEvidenceCheck(outcome: DeviceEvidenceOutcome): {
    check: EvidenceCheckV2;
    notTested: EvidencePackV2["notTested"];
};
/**
 * The pack with the device-evidence check added. No outcome: the very same pack object (absent = today's behaviour, byte for byte). Refuses a pack that already has the check, or whose
 * producer says another place than the outcome, or that would go over the pack's own limits.
 */
export declare function addDeviceEvidenceToPack(pack: EvidencePackV2, outcome: DeviceEvidenceOutcome | undefined): EvidencePackV2;
/**
 * The pull request's lines (O27): text only. Where it ran and that it is not proof, then each step with "before and after screenshots" and a link to the task page behind sign-in, or "Not run"
 * with its fixed reason. Every picture line carries the never-proof words, and a fake device's lines say it is not a real run. No image, no artifact address, no digest is ever written.
 * No outcome: no line (absent = today's behaviour).
 */
export declare function deviceEvidenceLines(outcome: DeviceEvidenceOutcome | undefined, options: {
    taskLink?: string | undefined;
}): string[];
export {};
