import { z } from "zod";
/** Sent only to a worker whose /ping lists it; an earlier worker's strict payload schema does not know the field. */
export declare const GENERAL_FAKES_FEATURE: "task.generalFakes.v1";
export declare const GENERAL_FAKES_MAX_SERVICES = 8;
export declare const GeneralFakeServiceSchema: z.ZodObject<{
    variable: z.ZodString;
    spec: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type GeneralFakeService = z.infer<typeof GeneralFakeServiceSchema>;
/** The project setting. Absent or `enabled: false`: off, and every run is exactly as it was before this setting existed. */
export declare const GeneralFakesSettingSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    services: z.ZodArray<z.ZodObject<{
        variable: z.ZodString;
        spec: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type GeneralFakesSetting = z.infer<typeof GeneralFakesSettingSchema>;
/** The CHECKS payload field: only the services, only when the setting is on with at least one. */
export declare const GeneralFakesPayloadSchema: z.ZodObject<{
    services: z.ZodArray<z.ZodObject<{
        variable: z.ZodString;
        spec: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type GeneralFakesPayload = z.infer<typeof GeneralFakesPayloadSchema>;
/** The payload for a stored setting, or undefined (off). A setting that no longer parses is off: fakes are never turned on by a damaged record. */
export declare function generalFakesPayloadOf(setting: unknown): GeneralFakesPayload | undefined;
/** Why a fake could not answer a call. The first three mean no fake was built for the service; the last two are about one call. */
export declare const GENERAL_FAKE_REASONS: readonly ["no_spec", "spec_unreadable", "spec_ambiguous", "operation_unsupported", "operation_unknown", "start_failed"];
export type GeneralFakeReason = (typeof GENERAL_FAKE_REASONS)[number];
/** "Not run" with the reason, in fixed words. A check that failed after a call its fake could not answer reads this, never "failed". */
export declare const GENERAL_FAKE_NOT_RUN_SENTENCES: Readonly<Record<GeneralFakeReason, string>>;
/** The trust class and its words: shared with the evidence vocabulary (check-kinds.ts), never a second spelling. */
export declare const GENERAL_FAKE_TRUST: "made_by_rovara";
export declare const GENERAL_FAKE_LABEL: string;
/** Said beside any check a Rovara-made fake answered, wherever it is reported as passed or failed (slice 2). Fixed words only: the shared label and the never-proof rule. */
export declare const GENERAL_FAKE_MADE_NOTE: string;
/** The setting is on but the checks run in a task sandbox or dev container: slice 1 serves fakes only on the local shell. Checks run exactly as without the setting. */
export declare const GENERAL_FAKES_LOCAL_ONLY_SENTENCE = "Rovara-made fakes were not used: for now they run only when checks run on this machine's local shell.";
/** The round's line: how many calls a Rovara-made fake answered. Fixed words and a number only. */
export declare function generalFakesRoundLine(served: number): string;
