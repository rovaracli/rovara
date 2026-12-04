import { z } from "zod";
/** At most this many install commands (a project's approved setup is a short list). */
export declare const EVAL_INSTALL_COMMANDS_MAX = 8;
/** The longest one install step may run, in milliseconds. */
export declare const EVAL_INSTALL_STEP_MAX_MS: number;
/** One approved setup install step: an argv (no shell), run in `cwd` (relative to the checkout). */
export declare const EvalInstallCommandSchema: z.ZodObject<{
    executable: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    cwd: z.ZodString;
}, z.core.$strict>;
export type EvalInstallCommand = z.infer<typeof EvalInstallCommandSchema>;
export declare const EvalEnvironmentSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"saved">;
    repository: z.ZodString;
    digest: z.ZodString;
    environmentKey: z.ZodString;
    testEnvRevision: z.ZodNumber;
    directory: z.ZodString;
    login: z.ZodObject<{
        registry: z.ZodString;
        repository: z.ZodString;
        username: z.ZodEnum<{
            AWS: "AWS";
            "rovara-local": "rovara-local";
        }> | z.ZodLiteral<"AWS">;
        password: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>;
    fallbackInstall: z.ZodOptional<z.ZodArray<z.ZodObject<{
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        cwd: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"install">;
    commands: z.ZodArray<z.ZodObject<{
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        cwd: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
export type EvalEnvironment = z.infer<typeof EvalEnvironmentSchema>;
