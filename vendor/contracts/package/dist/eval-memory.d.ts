import { z } from "zod";
import { type MemoryInput } from "./lessons.js";
/** The arms of the two-arm contract. New results name the pipeline of an "on" arm; these are still read. */
export declare const EVAL_MEMORY_ARMS: readonly ["off", "on"];
export declare const EvalMemoryArmSchema: z.ZodEnum<{
    off: "off";
    on: "on";
}>;
export type EvalMemoryArm = z.infer<typeof EvalMemoryArmSchema>;
/** How many different arms one batch may name. */
export declare const EVAL_ARMS_MAX = 8;
/** The pipeline label a bare "on" of an old result is read as. */
export declare const LEGACY_PIPELINE = "legacy";
export declare const EVAL_ARM_KINDS: readonly ["off", "on", "file", "mcp"];
export type EvalArmKind = (typeof EVAL_ARM_KINDS)[number];
export declare const ARM_NAME_ERROR = "An arm is off, on:<pipeline>, file:<label> or mcp:<label>, with a lowercase label of letters, digits and hyphens.";
export interface ParsedArm {
    /** The canonical name: `off`, `on:<pipeline>`, `file:<label>` or `mcp:<label>`. */
    name: string;
    kind: EvalArmKind;
    /** The pipeline (or lesson set) the arm reads. Absent for `off`. */
    label?: string;
    /** The name was the bare "on" of the two-arm contract. */
    legacy?: true;
}
/** Reads an arm name, or throws. The bare "on" is accepted as `on:legacy`; no other name without a label is. */
export declare function parseArm(name: unknown): ParsedArm;
/** The canonical name of an arm: the bare "on" becomes `on:legacy`. */
export declare const canonicalArm: (name: unknown) => string;
/** The pipeline an arm reads, or undefined for `off`. */
export declare const armPipeline: (name: string) => string | undefined;
export declare const EvalArmNameSchema: z.ZodString;
/** Which arms run for each task: up to EVAL_ARMS_MAX different ones (the bare "on" and "on:legacy" are the same arm). */
export declare const EvalMemoryDimensionSchema: z.ZodArray<z.ZodString>;
export type EvalMemoryDimension = z.infer<typeof EvalMemoryDimensionSchema>;
/** The arms to expand a batch by: the listed ones, or a single arm with no memory setting when the batch names none (a run exactly as before). */
export declare function evalMemoryArms(dimension: EvalMemoryDimension | undefined): ReadonlyArray<string | undefined>;
/** How many times the dimension multiplies a batch's run count. */
export declare const evalMemoryArmCount: (dimension: EvalMemoryDimension | undefined) => number;
/** The dispatch `memory` input an arm stands for. An "on" arm needs the frozen snapshot it reads; an eval run never gets `live`. A file or MCP arm is not a Rovara task's memory. */
export declare function memoryInputForArm(arm: string, snapshotId?: string): MemoryInput;
export interface MemoryArmRow {
    task: string;
    /** The repeat of the task (1 when the batch does not repeat). Arms are paired repeat by repeat. */
    repeat?: number;
    arm: EvalMemoryArm;
    /** Whether the run was graded resolved. `undefined`: the run was not graded (it failed, was cancelled or retried), so its pair is left out. */
    resolved: boolean | undefined;
}
export interface ArmResult {
    runs: number;
    resolved: number;
    rate: number | null;
    low: number;
    high: number;
}
export interface MemoryArmComparison {
    /** Task runs graded in BOTH arms: the common ground both rates are over. */
    pairs: number;
    /** Task runs left out because one arm was missing or not graded. */
    unpaired: number;
    on: ArmResult;
    off: ArmResult;
    /** on rate minus off rate over the pairs, or null with no pairs. */
    delta: number | null;
    bothResolved: number;
    onlyWithMemory: number;
    onlyWithoutMemory: number;
    neither: number;
}
/** Pairs the rows by task and repeat. A row listed twice for one arm is refused (it would count a run twice); an ungraded row takes its pair out of both rates. */
export declare function compareMemoryArms(rows: readonly MemoryArmRow[]): MemoryArmComparison;
export interface ArmRunRow {
    task: string;
    /** The repeat of the task (1 when the batch does not repeat). Arms are paired repeat by repeat. */
    repeat?: number;
    /** An arm name; the bare "on" is read as `on:legacy`. */
    arm: string;
    /** Whether the run was graded resolved. `undefined`: the run was not graded, so its run is left out of every arm. */
    resolved: boolean | undefined;
}
/**
 * Reads result rows written by the two-arm contract (arm "on" / "off") or by this one. A row that is not an object, names no task, an unknown arm or a `resolved` that is not true, false or absent is refused: a
 * result is never read with rows quietly left out.
 */
export declare function readArmRows(raw: unknown): ArmRunRow[];
export interface ArmsDiscordance {
    /** The pair, in the order of `arms`. */
    a: string;
    b: string;
    /** Tasks only `a` solved (most of its graded repeats resolved, and not most of `b`'s), and tasks only `b` solved. */
    onlyA: string[];
    onlyB: string[];
}
export interface ArmsComparison {
    /** Every arm that had a row: `off` first, then the others by name, whatever the order of the rows. */
    arms: string[];
    /** Task runs graded in EVERY arm: the common ground every rate is over. */
    pairs: number;
    /** Task runs left out because an arm was missing or did not grade them. */
    unpaired: number;
    perArm: Record<string, ArmResult>;
    /**
     * Per ARM, the same over TASKS (a task is solved by an arm when more than half of its graded repeats resolved). The repeats of one task are not independent, so the run-level interval above is narrower than the truth;
     * this one counts each task once.
     */
    perArmTasks: Record<string, ArmResult>;
    /** Every pair of arms, with the tasks only one of them solved. A task is solved by an arm when MORE than half of its graded repeats resolved (a tie is not solved). */
    discordant: ArmsDiscordance[];
}
/** Compares any number of arms over the runs graded in all of them. A run listed twice for one arm is refused. */
export declare function compareArms(input: readonly ArmRunRow[]): ArmsComparison;
/** The memory of a replay copy: none, or exactly one frozen snapshot. A copy never reads live memory. */
export declare const EvalCopyMemorySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"off">;
}, z.core.$strict>, z.ZodObject<{
    mode: z.ZodLiteral<"snapshot">;
    snapshotId: z.ZodString;
}, z.core.$strict>], "mode">;
export type EvalCopyMemory = z.infer<typeof EvalCopyMemorySchema>;
