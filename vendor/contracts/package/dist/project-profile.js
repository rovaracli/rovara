// ONE-PLAN 1210 (PLAN.md section 6.2, Appendix B.1): capabilities, not levels. A project is profiled per unit (a repo, or a unit of a monorepo) on first touch; each capability is
// verified, missing or not needed, with where it came from and the evidence. A missing capability LOWERS PROOF, it never blocks the task (P7): it carries the reason and one action
// that closes the gap. Read TOLERANTLY (P4): a capability that does not read is left out of its unit, not the whole profile. Pure zod, browser-safe.
import { z } from "zod";
import { TaskViewActionSchema } from "./task-view-action.js";
import { listOf, maybe, shortText } from "./tolerant-read.js";
export const CAPABILITY_STATES = ["verified", "missing", "not_needed"];
export const CAPABILITY_SOURCES = ["repo_rules", "scan", "ci", "compose", "person", "agent"];
/** The capabilities of a unit, in the order a setup page lists them. */
export const CAPABILITY_NAMES = ["read", "build", "test", "app", "ci"];
const EvidenceSchema = z.looseObject({ runId: z.string().max(256), commit: z.string().max(64), at: z.string().max(64), logLink: z.string().max(2048) });
const GapSchema = z.looseObject({ why: shortText(300), fix: TaskViewActionSchema });
/** The tolerant reader of one capability whose value reads with `value`. A value that does not read is left out; the state stays. */
export function capabilitySchema(value) {
    return z.looseObject({
        state: z.enum(CAPABILITY_STATES),
        stale: maybe(z.boolean()),
        value: maybe(value),
        source: z.enum(CAPABILITY_SOURCES).catch("agent"),
        evidence: maybe(EvidenceSchema),
        gap: maybe(GapSchema),
    });
}
const strings = (max) => listOf(z.string().max(2000), max);
const ReadValue = z.looseObject({ rules: strings(200), canPush: z.boolean() });
const BuildValue = z.looseObject({
    toolchain: z.record(z.string().max(64), z.string().max(64)).catch({}), install: strings(50), build: strings(50), resources: z.enum(["small", "medium", "large"]).catch("medium"), docker: z.boolean(),
});
const TestValue = z.looseObject({ command: z.string().max(2000), tests: z.number().int().nonnegative(), minutes: z.number().nonnegative(), baselineRef: z.string().max(1024) });
const AppValue = z.looseObject({
    start: z.string().max(2000), port: z.number().int().min(1).max(65_535), health: z.string().max(2048), pages: strings(100), services: strings(50),
    env: listOf(z.looseObject({ name: z.string().min(1).max(256), kind: z.enum(["rovara_makes", "safe_fake", "person"]) }), 200),
});
const CiValue = z.looseObject({ required: strings(100), statusesReadable: z.boolean(), logsReadable: z.boolean(), medianMinutes: maybe(z.number().nonnegative()) });
export const UnitProfileSchema = z.looseObject({
    path: z.string().max(1024),
    language: strings(20),
    read: maybe(capabilitySchema(ReadValue)),
    build: maybe(capabilitySchema(BuildValue)),
    test: maybe(capabilitySchema(TestValue)),
    app: maybe(capabilitySchema(AppValue)),
    ci: maybe(capabilitySchema(CiValue)),
    snapshot: maybe(z.looseObject({ imageRef: z.string().max(1024), commit: z.string().max(64) })),
});
export const ProjectProfileSchema = z.looseObject({
    projectId: z.string().min(1).max(256),
    version: z.number().int().nonnegative(),
    units: listOf(UnitProfileSchema, 200),
    updatedAt: z.string().max(64),
});
/** The capabilities of a unit that are missing, in page order, each with its gap (what a "Not checked" line and its fix come from). */
export function missingCapabilities(unit) {
    return CAPABILITY_NAMES.flatMap((name) => {
        const capability = unit[name];
        return capability?.state === "missing" ? [{ name, gap: capability.gap }] : [];
    });
}
