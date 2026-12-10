import { z } from "zod";
import { type TaskViewAction } from "./task-view-action.js";
export declare const CAPABILITY_STATES: readonly ["verified", "missing", "not_needed"];
export type CapabilityState = (typeof CAPABILITY_STATES)[number];
export declare const CAPABILITY_SOURCES: readonly ["repo_rules", "scan", "ci", "compose", "person", "agent"];
export type CapabilitySource = (typeof CAPABILITY_SOURCES)[number];
/** The capabilities of a unit, in the order a setup page lists them. */
export declare const CAPABILITY_NAMES: readonly ["read", "build", "test", "app", "ci"];
export type CapabilityName = (typeof CAPABILITY_NAMES)[number];
export type CapabilityEvidence = {
    runId: string;
    commit: string;
    at: string;
    logLink: string;
};
export type Capability<T> = {
    state: CapabilityState;
    /** A task found drift; a re-run is queued. */
    stale?: boolean | undefined;
    value?: T | undefined;
    source: CapabilitySource;
    evidence?: CapabilityEvidence | undefined;
    /** When missing: why, and the one action that closes the gap. */
    gap?: {
        why: string;
        fix: TaskViewAction;
    } | undefined;
};
/** The tolerant reader of one capability whose value reads with `value`. A value that does not read is left out; the state stays. */
export declare function capabilitySchema<T>(value: z.ZodType<T, unknown>): z.ZodType<Capability<T>, unknown>;
export type ReadCapability = {
    rules: string[];
    canPush: boolean;
};
export type BuildCapability = {
    toolchain: Record<string, string>;
    install: string[];
    build: string[];
    resources: "small" | "medium" | "large";
    docker: boolean;
};
/** `baselineRef` is an object-store key, never the baseline inline. */
export type TestCapability = {
    command: string;
    tests: number;
    minutes: number;
    baselineRef: string;
};
export type AppEnvKind = "rovara_makes" | "safe_fake" | "person";
export type AppCapability = {
    start: string;
    port: number;
    health: string;
    pages: string[];
    services: string[];
    env: {
        name: string;
        kind: AppEnvKind;
    }[];
};
export type CiCapability = {
    required: string[];
    statusesReadable: boolean;
    logsReadable: boolean;
    medianMinutes?: number | undefined;
};
/** A repo, or a unit of a monorepo, profiled on first touch. A capability that does not read is left out (the page then shows it as not profiled). */
export type UnitProfile = {
    path: string;
    language: string[];
    read?: Capability<ReadCapability> | undefined;
    build?: Capability<BuildCapability> | undefined;
    test?: Capability<TestCapability> | undefined;
    app?: Capability<AppCapability> | undefined;
    ci?: Capability<CiCapability> | undefined;
    /** Start tasks from here. */
    snapshot?: {
        imageRef: string;
        commit: string;
    } | undefined;
};
export declare const UnitProfileSchema: z.ZodType<UnitProfile, unknown>;
/** A project's profile: its units, and when it was last profiled. `version` rises on every change. */
export type ProjectProfile = {
    projectId: string;
    version: number;
    units: UnitProfile[];
    updatedAt: string;
};
export declare const ProjectProfileSchema: z.ZodType<ProjectProfile, unknown>;
/** The capabilities of a unit that are missing, in page order, each with its gap (what a "Not checked" line and its fix come from). */
export declare function missingCapabilities(unit: UnitProfile): {
    name: CapabilityName;
    gap?: {
        why: string;
        fix: TaskViewAction;
    } | undefined;
}[];
