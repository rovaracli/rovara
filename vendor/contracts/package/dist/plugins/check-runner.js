// The CheckRunner port: external build and check results (GitHub Actions, CodeBuild, a customer's build system). Only this layer is new.
// The in-sandbox checks the worker runs itself (setup and test commands, measured before and after) are not part of it.
import { z } from "zod";
import { ChangeRequestRefSchema, CheckSchema } from "./code-host.js";
import { BranchNameSchema, ExternalIdSchema, ISO_TIME, PluginKindSchema, RepositoryRefSchema, RevisionSchema } from "./common.js";
export const CheckRunnerCapabilitiesSchema = z.object({
    /** `listChecks` answers for a change request. */
    listByChangeRequest: z.boolean(),
    /** `listChecks` answers for a bare revision. */
    listByRevision: z.boolean(),
    logTail: z.boolean(),
    /** `start` is offered (CodeBuild gates today). */
    start: z.boolean(),
    rerun: z.boolean(),
}).strict();
/** One run the runner started or knows by id: which runner, and its own id. */
export const CheckRunRefSchema = z.object({ runner: PluginKindSchema, id: ExternalIdSchema }).strict();
/** What a listing is asked about. */
export const CheckTargetSchema = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("change-request"), ref: ChangeRequestRefSchema }).strict(),
    z.object({ kind: z.literal("revision"), repository: RepositoryRefSchema, revision: RevisionSchema }).strict(),
    /** One run already known by id (a build the broker started). */
    z.object({ kind: z.literal("run"), repository: RepositoryRefSchema, revision: RevisionSchema, run: CheckRunRefSchema, gate: z.string().min(1).max(200), project: z.string().min(1).max(200).optional() }).strict(),
]);
/** What `start` is asked to run: one named gate of a repository at one revision, once (the idempotency key makes a retry the same run). */
export const CheckStartRequestSchema = z.object({
    repository: RepositoryRefSchema,
    revision: RevisionSchema,
    gate: z.string().min(1).max(200),
    /** The runner's own project or pipeline name. */
    project: z.string().min(1).max(200),
    timeoutMinutes: z.number().int().min(1).max(480),
    idempotencyKey: z.string().min(1).max(200),
}).strict();
/**
 * TE-E0 option A: what a runner knows about one run beyond its result: when it started and finished, which attempt it was (1 for the first run, 2 for a re-run: the evidence says "passed on run 2",
 * never a plain pass, and says nothing when the attempt is not known), and the run it belongs to (where its reports are). Every field is present only when the runner read it.
 */
export const CheckRunFactsSchema = z.object({
    /** Provider-reported source revision; absent when it cannot be verified. */
    resolvedRevision: RevisionSchema.optional(),
    startedAt: ISO_TIME.optional(),
    completedAt: ISO_TIME.optional(),
    attempt: z.number().int().min(1).max(1_000).optional(),
    workflowRunId: ExternalIdSchema.optional(),
}).strict();
/** Where to look for a check's latest run: a commit (the base commit) or a branch's head (the main branch's latest run). */
export const CheckLookupSchema = z.union([z.object({ revision: RevisionSchema }).strict(), z.object({ branch: BranchNameSchema }).strict()]);
/** The latest run of a named check, with the commit it ran on. */
export const LatestCheckSchema = z.object({ revision: RevisionSchema, check: CheckSchema }).strict();
/** A check name a runner has seen reported, with the reporting app when there is one: what the setup screen lists for a customer to mark. */
export const SeenCheckSchema = z.object({ name: z.string().min(1).max(200), source: z.string().min(1).max(200).optional() }).strict();
