import { z } from "zod";
/** How much of the repository the scan could read: `read` (everything it looks at), `partial` (the host cut its file list, a limit was reached or a file was too slow: it says so and guesses nothing), `unavailable` (not read at all). */
export declare const SCAN_STATES: readonly ["read", "partial", "unavailable"];
/** The sentences a scan says in fixed words. */
export declare const SCAN_WORDS: {
    readonly partial: "Rovara could only read part of this repository, so this is what it found there and nothing more.";
    readonly unavailable: "Rovara could not read this repository just now.";
    readonly tooSlow: "Reading this repository took too long and was stopped, so this is only part of it.";
    readonly noGuard: "Rovara could not start the safe reader for this repository just now.";
    readonly notRepository: "That repository is not one of this project's.";
};
export declare const ScanVersionSchema: z.ZodObject<{
    tool: z.ZodString;
    spec: z.ZodString;
    folder: z.ZodString;
    source: z.ZodObject<{
        kind: z.ZodCatch<z.ZodEnum<{
            scan: "scan";
            ci: "ci";
        }>>;
        detector: z.ZodOptional<z.ZodString>;
        file: z.ZodOptional<z.ZodString>;
        quote: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>;
}, z.core.$loose>;
export type ScanVersion = z.infer<typeof ScanVersionSchema>;
export declare const ScanBrowserSchema: z.ZodObject<{
    tool: z.ZodString;
    how: z.ZodCatch<z.ZodEnum<{
        on_install: "on_install";
        separate_step: "separate_step";
    }>>;
    file: z.ZodOptional<z.ZodString>;
    quote: z.ZodOptional<z.ZodString>;
    hosts: z.ZodArray<z.ZodString>;
}, z.core.$loose>;
export declare const ScanRegistrySchema: z.ZodObject<{
    kind: z.ZodString;
    name: z.ZodString;
    file: z.ZodString;
}, z.core.$loose>;
export declare const ScanRepoSchema: z.ZodObject<{
    repo: z.ZodString;
    commit: z.ZodString;
    state: z.ZodCatch<z.ZodEnum<{
        read: "read";
        unavailable: "unavailable";
        partial: "partial";
    }>>;
    words: z.ZodOptional<z.ZodString>;
    scannerVersion: z.ZodString;
    digest: z.ZodString;
    ecosystems: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        folder: z.ZodString;
        manager: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    install: z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"scan">;
            detector: z.ZodOptional<z.ZodString>;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"ci">;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"person">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"learned">;
            taskId: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"unknown">;
        }, z.core.$loose>]>>;
        secrets: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    }, z.core.$loose>>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        text: z.ZodString;
        kind: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>>;
        reportPath: z.ZodOptional<z.ZodString>;
        coveragePath: z.ZodOptional<z.ZodString>;
        sarifPath: z.ZodOptional<z.ZodString>;
        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        timeoutSeconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        baseline: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                passing: "passing";
                failing: "failing";
            }>;
            at: z.ZodString;
        }, z.core.$loose>>>;
        source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"scan">;
            detector: z.ZodOptional<z.ZodString>;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"ci">;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"person">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"learned">;
            taskId: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"unknown">;
        }, z.core.$loose>]>>;
    }, z.core.$loose>>;
    versions: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        spec: z.ZodString;
        folder: z.ZodString;
        source: z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                scan: "scan";
                ci: "ci";
            }>>;
            detector: z.ZodOptional<z.ZodString>;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>;
    }, z.core.$loose>>;
    browserDownloads: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        how: z.ZodCatch<z.ZodEnum<{
            on_install: "on_install";
            separate_step: "separate_step";
        }>>;
        file: z.ZodOptional<z.ZodString>;
        quote: z.ZodOptional<z.ZodString>;
        hosts: z.ZodArray<z.ZodString>;
    }, z.core.$loose>>;
    registries: z.ZodArray<z.ZodObject<{
        kind: z.ZodString;
        name: z.ZodString;
        file: z.ZodString;
    }, z.core.$loose>>;
    notes: z.ZodArray<z.ZodString>;
}, z.core.$loose>;
export type ScanRepo = z.infer<typeof ScanRepoSchema>;
export declare const SCAN_EXAMPLE: ScanRepo;
