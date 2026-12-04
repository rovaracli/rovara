import { z } from "zod";
/** The file the executor writes into its out directory once it has looked at Chromium's renderer processes. */
export declare const E2E_CHROMIUM_SANDBOX_FILE: "chromium-sandbox.json";
/** What the executor read from `/proc/<pid>` for one Chromium process of its container. */
export declare const ChromiumSandboxProcessSchema: z.ZodObject<{
    pid: z.ZodNumber;
    nsPidDepth: z.ZodNumber;
    seccompFilters: z.ZodNumber;
    uidMap: z.ZodString;
}, z.core.$strict>;
export type ChromiumSandboxProcess = z.infer<typeof ChromiumSandboxProcessSchema>;
/**
 * The raw facts, never a verdict: `evaluateChromiumSandbox` is the one place they are judged, by the executor when it decides whether to go on and by the
 * registrar when it re-derives a qualification probe from the retained bytes.
 */
export declare const ChromiumSandboxAttestationSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-executor-chromium-sandbox/v1">;
    runId: z.ZodString;
    groupId: z.ZodString;
    browser: z.ZodObject<{
        pid: z.ZodNumber;
        nsPidDepth: z.ZodNumber;
        seccompFilters: z.ZodNumber;
        uidMap: z.ZodString;
    }, z.core.$strict>;
    renderers: z.ZodArray<z.ZodObject<{
        pid: z.ZodNumber;
        nsPidDepth: z.ZodNumber;
        seccompFilters: z.ZodNumber;
        uidMap: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ChromiumSandboxAttestation = z.infer<typeof ChromiumSandboxAttestationSchema>;
export type ChromiumSandboxVerdict = Readonly<{
    sandboxed: true;
} | {
    sandboxed: false;
    reason: string;
}>;
/**
 * Chromium's sandbox is on when every renderer process has what a `--no-sandbox` renderer lacks: a seccomp filter beyond the ones the browser (and so the
 * container) already has, a PID namespace of its own, and a user namespace of its own. At least one renderer must have been observed, or nothing was shown.
 */
export declare function evaluateChromiumSandbox(attestation: ChromiumSandboxAttestation): ChromiumSandboxVerdict;
