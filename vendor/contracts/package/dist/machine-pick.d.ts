import { z } from "zod";
import { type MachineSizeRow } from "./machine-size.js";
/** The size a project starts on and falls back to: x86, 2 vCPU, 8 GB (m6i.large). Measured runs move a project up from here; an admin can choose any size. */
export declare const MACHINE_DEFAULT_ROW = "x86_64-2-8";
/** The largest size auto-pick may choose: x86, 8 vCPU, 32 GB. Larger sizes only by an override. */
export declare const MACHINE_AUTO_MAX_ROW = "x86_64-8-32";
/** Measured runs needed before memory or time moves the pick off the default. An out-of-memory kill needs one. */
export declare const MACHINE_MIN_RUNS = 3;
/** How many of the newest runs the pick reads. */
export declare const MACHINE_RECENT_RUNS = 20;
/** A run this long (p95) with busy CPUs gets one size more. */
export declare const MACHINE_LONG_RUN_MS: number;
/** Average CPU busy percent (p95 over the runs that reported it) from which a long run counts as CPU-bound. */
export declare const MACHINE_BUSY_PERCENT = 80;
/** What a worker reports about one run of a preparation or a task. Every field but the first two is optional: a worker that cannot read it leaves it out. */
export declare const MachineUseSchema: z.ZodObject<{
    peakMemoryMiB: z.ZodNumber & z.ZodType<number, number, z.core.$ZodTypeInternals<number, number>>;
    wallMs: z.ZodNumber;
    cpuBusyPercent: z.ZodOptional<z.ZodNumber>;
    oomKilled: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export type MachineUse = z.infer<typeof MachineUseSchema>;
/** A stored or posted use, read tolerantly: unknown fields are dropped and anything that does not read is "not measured", never an error. */
export declare function readMachineUse(value: unknown): MachineUse | undefined;
export declare const MACHINE_REASON_CODES: readonly ["admin_override", "oom_retry", "measured_memory", "auto_limit", "measured_time", "measured_default", "unmeasured_default"];
export declare const MachineReasonSchema: z.ZodObject<{
    code: z.ZodEnum<{
        admin_override: "admin_override";
        oom_retry: "oom_retry";
        measured_memory: "measured_memory";
        auto_limit: "auto_limit";
        measured_time: "measured_time";
        measured_default: "measured_default";
        unmeasured_default: "unmeasured_default";
    }>;
    runs: z.ZodOptional<z.ZodNumber>;
    peakMemoryMiB: z.ZodOptional<z.ZodNumber>;
    wallMs: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export type MachineReason = z.infer<typeof MachineReasonSchema>;
/** A reason stored on a record, read tolerantly (a code this build does not know is no reason). */
export declare function readMachineReason(value: unknown): MachineReason | undefined;
/** One recent run: what it used and the size it ran on (absent when unknown). */
export interface MachineRun {
    rowId?: string | undefined;
    use: MachineUse;
}
export interface MachinePickResult {
    rowId: string;
    reason: MachineReason;
}
/**
 * The x86 row an override or a run's size stands for: an x86 row as it is, and an `arm64-N-M` id that an earlier release stored as the x86 row of the same vCPUs and memory
 * (the one place an arm string is still read: a stored choice must not turn into the default size). Anything else: none.
 */
export declare function x86RowOf(rowId: unknown): MachineSizeRow | undefined;
/**
 * The size and the reason. `runs` newest first; only the newest MACHINE_RECENT_RUNS are read. Pure: the same inputs always give the same answer, a bigger p95 peak never gives a smaller size, and without an
 * override the answer is never below the default or above the auto limit unless an out-of-memory kill asks for more (never above the auto limit either: a project that needs more asks an admin to override).
 */
export declare function pickMachine(input: {
    override?: unknown;
    runs?: readonly MachineRun[];
}): MachinePickResult;
/** A size in fixed words, from its id. An id that is not one of the rows has no label. */
export declare function machineRowLabel(rowId: string): string | undefined;
/** The size an EC2 instance type launched as, in the same fixed words (`x86, 2 vCPU, 8 GB`); none for a type that is not one of the rows, never a guess. */
export declare function machineLabelOfInstanceType(instanceType: unknown): string | undefined;
/** The plain reason a size was chosen. Every sentence is made here from the code and its numbers; nothing else reaches a person. */
export declare function machineReasonWords(rowId: string, reason: MachineReason): string;
