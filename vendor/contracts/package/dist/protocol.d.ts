import { z } from "zod";
import { type ModelSelection } from "./models-node.js";
export declare const AGENTX_PROTOCOL_VERSION: 1;
/**
 * Optional invocation fields that this build's worker parses and an older one does not (spec 053).
 * Worker payload schemas are strict, and a running EC2 worker keeps its image until the idle reaper
 * stops it, so an older worker rejects an invocation that carries one of these. A worker reports the
 * list on GET /ping, and the eval runner image release records it beside the image, so the control
 * plane sends such a field only to a build that lists it.
 */
/** SR-1 (switch `cr`): the second reviewer inside a REVIEW operation. Sent only to a worker that lists it; an older worker gets the review without it (it runs as today) and its result has no second-review key. */
export declare const SECOND_REVIEWER_FEATURE: "task.workflowSecondReviewer.v1";
/** DR5: the design-review form of the PLAN_CRITIQUE operation (`designReview` binding). A worker without it is never sent the binding; the broker refuses delivery instead (ec2-delivery.ts). */
export declare const DESIGN_REVIEW_WORKER_FEATURE: "task.designReview.v1";
/** Per-run dollar stop: the worker reports a run's usage while it runs (`usageCheckpoints` on a task invocation). A deployed install sends a model step only to a worker that lists it. */
export declare const USAGE_CHECKPOINTS_FEATURE: "task.usageCheckpoints.v1";
/**
 * The worker feature that reads `checkReportNewTests` on a build (IMPLEMENT) run. A worker that lists it compares the tests the builder added or changed with the code as it was before the change, gives the builder
 * one extra turn for a test that proves nothing, and puts `newTests` on its check report. `CheckReportSchema` is strict, so a broker that does not know `newTests` would refuse that report: the worker does all of this only
 * when the broker sent `checkReportNewTests`, which only a broker that knows the field does, and a broker sends it only to a worker that lists this (an older worker's strict parse would refuse the field).
 */
export declare const CHECK_REPORT_NEW_TESTS_FEATURE: "task.checkReportNewTests.v1";
/** The cancel of a run a spending limit stopped carries the limit's words (`payload.reason`), so the worker's last line says why it stopped. Sent only to a worker that lists it (its strict parse would refuse the field); any other worker gets the cancel as before. */
/**
 * The worker feature that reads `detectedChecks` on a build (IMPLEMENT) run: the test commands Rovara detected in the repository's own files, which the worker runs at the end of the build when the task selected no check
 * and the builder ran no test command Rovara can replay. A worker that does not list it is sent none (its strict parse would refuse the field) and the task is "Not verified" as before.
 */
export declare const DETECTED_CHECKS_FEATURE: "task.detectedChecks.v1";
/** The most detected test commands one build is sent. */
export declare const DETECTED_CHECKS_MAX = 3;
export declare const CANCEL_REASON_FEATURE: "task.cancelReason.v1";
/** The most characters of a cancel's reason. */
export declare const CANCEL_REASON_MAX_CHARS = 500;
/** Broker-owned eval trigger and prior usage; repository data cannot request spend. */
export declare const EvalRequestSchema: z.ZodObject<{
    aiChange: z.ZodLiteral<true>;
    reason: z.ZodLiteral<"eval_hint">;
    evalPass: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    callsAlreadyUsed: z.ZodNumber;
    costAlreadyUsedMicros: z.ZodNumber;
}, z.core.$strict>;
export type EvalRequest = z.infer<typeof EvalRequestSchema>;
/**
 * The model gateway's address as the broker delivers it with an eval request (`evalGatewayUrl`): exactly an https origin (no credentials, path, query or fragment), at most 512 characters.
 * The same rule as the broker's `readGatewayUrl`; the worker checks it again (`evalGatewayOriginFrom`) before it binds anything.
 */
export declare const EvalGatewayOriginSchema: z.ZodString;
export declare const WORKER_INVOCATION_FEATURES: readonly ["task.modelPolicy", "maintain.lockfileRegeneration", "model.thinkingLevel", "task.readiness", "task.workflowMode", "task.workflowReview", "task.workflowChecks", "task.workflowFeedbackReview", "task.workflowFeedbackApproval", "publish.reportChecks", "task.workflowBase", "publish.candidateTree", "publish.workflowBase", "publish.loginBypassRelease", "publish.mode", "publish.contextDigest", "task.workflowReviewChecks", "task.structuredPlans", "task.workflowReviewPlan", "task.workflowPullRequestUpdate", "task.codeAnchors", "task.workflowReviewFeedback", "task.workflowReviewNote", "task.workflowReviewContext.v1", "task.workflowSecurityTier.v1", "task.workflowReviewers", "model.chatgpt", "task.workflowDependencies", "task.workflowE2EAdmission", "task.workflowE2EApplicationPlan", "task.workflowE2EApplicationChecks", "task.workflowE2EApplicationChecks.v2", "task.workflowE2EBaselineChecks", "task.workflowE2EBaselineSource", "task.workflowE2EAgentSteps.v1", "task.workflowE2ECaptureExtras.v1", "task.workflowE2EReplayChecks.v1", "task.workflowE2EModelFreeLimits.v1", "task.workflowE2EAgentModelChoice.v1", "task.agentStep", "task.agentRun", "task.agentGrounding.v1", "model.route", "task.workflowUnderstand", "task.workflowPlanCritique", "task.workflowParallelParts", "task.workflowFix", "task.workflowFeedbackAutonomy", "maintain.workflowSync", "task.setupDraft", "task.setupProposal.v2", "publish.branchOnly", "close.trashBundle", "task.workflowReviewRisk", "task.workflowPlanDryRun.v1", "task.workflowE2EGroundingChecks.v1", "task.workflowE2EMidStepSync.v1", "task.liveSteer.v1", "task.workflowApprovedPlan.v1", "task.setupAgent.v1", "task.environmentRun.v1", "task.environmentRun.v2", "task.environmentRun.testServices.v1", "task.setupAgent.carryOver.v1", "task.wikiBuild.v1", "task.setupRecipes.v1", "prepare.metaRepo", "task.contextSources.v1", "task.specWrite.v1", "task.workflowReviewSpec.v1", "task.learnedContext.v1", "task.wikiContext.v1", "task.knowledgeContext.v1", "task.ownerRedirect.v1", "task.peek.v1", "publish.attribution", "task.diagnosis.v1", "task.evidenceCapture.v1", "task.browserEvidence.v1", "task.browserEvidenceVideo.v1", "task.browserEvidenceAssertions.v1", "task.browserEvidenceSignedIn.v1", "task.signedInRunner.v1", "task.signedInSignUp.v1", "task.browserEvidenceCoding.v1", "task.browserEvidenceCodingAssertions.v1", "task.browserEvidenceMeasures.v1", "task.signedInMeasures.v1", "task.browserEvidenceStates.v1", "task.reviewBrowserEvidence.v1", "task.evalRound.v1", "task.evalGateway.v1", "prepare.evalHealth.v1", "task.testEnvDetect.v1", "task.testEnvironment.v1", "task.testEnvCoveragePath.v1", "task.flakyRerun.v1", "task.testServices.v1", "task.testServices.aws.v1", "task.testServices.aws.allServices.v1", "task.testServices.fake.v1", "task.testServices.companyImage.v1", "task.testServices.fileSeed.v1", "task.testServices.seedLock.v1", "task.testServices.autoDerived.v1", "prepare.registries.v1", "prepare.registries.companyInstallStep.v1", "prepare.registries.companyFormats.v1", "prepare.registries.withheld.v1", "invocation.egressPolicy.v1", "prepare.savedEnv.v1", "prepare.savedEnvBuild.v1", "prepare.pins.v1", "prepare.bestEffort.v1", "prepare.pinnedBestEffort.v1", "prepare.phases.v1", "prepare.projectSecrets.v1", "repository.credentialKinds.v1", "task.workflowSecondReviewer.v1", "task.designReview.v1", "task.detectedChecks.v1", "task.nightlyRun.v1", "task.standingInstructions.v1", "task.evalFiles.v1", "task.generalFakes.v1", "task.usageCheckpoints.v1", "task.testEnvBaseline.v1", "task.testEnvMultiRepo.v1", "task.evalPromptLocations.v1", "task.rovaraSkills.v1", "task.cancelReason.v1", "task.checkReportNewTests.v1", "task.mutationCheck.v1", "task.provesTests.v1", "task.promptChecks.v1", "task.requirementKinds.v1", "task.requirementKinds.v2"];
export type WorkerInvocationFeature = (typeof WORKER_INVOCATION_FEATURES)[number] | "project.setupSmoke";
/** An agent step's payload (`agentStep`) goes only to a worker that lists this; the agent kind also needs AGENT_RUN_FEATURE. */
export declare const AGENT_STEP_FEATURE: "task.agentStep";
export declare const AGENT_RUN_FEATURE: "task.agentRun";
/**
 * A worker that lists this checks an agent step's report against the tool calls it made and sends `agentStepResult.grounding` with every step (grounded or unverified).
 * Nothing is sent to the worker for it, so an older worker is never refused: it sends no grounding, the broker has no signal and treats the step as it always did.
 */
export declare const AGENT_GROUNDING_FEATURE: "task.agentGrounding.v1";
/** A routed model (`modelRoute`) goes only to a worker that lists this. */
export declare const MODEL_ROUTE_FEATURE: "model.route";
/** What a delivery says when the worker lacks a feature an agent step or a model route needs. Such a field is never dropped. */
export declare const AGENT_WORKER_OUTDATED = "This agent needs a newer worker. Ask an admin to upgrade Rovara.";
/**
 * The worker tries a coding plan's proposed checks on the unchanged code while it plans, and reports only a fixed class per check (see PlanDryRunReportSchema).
 * Nothing in an invocation asks for it: a worker that lists this feature does it for every structured coding plan that proposes checks. The planner is asked for
 * `expectOnBase` only from a worker that lists it.
 */
/** T7a: the feature a worker lists when it can export a plan's base source and run a grounding round (see E2EWorkflowAdmissionRefSchema `purpose: "grounding"`). */
export declare const GROUNDING_CHECKS_FEATURE: "task.workflowE2EGroundingChecks.v1";
export declare const PLAN_DRY_RUN_FEATURE: "task.workflowPlanDryRun.v1";
/** Per-test proof (owner 2026-12-13): a worker that lists this parses a coding plan's `provesTests` (the requirement-to-test links); the planner is asked for them only from such a worker (an older one's strict plan parser would refuse a plan that carried them). */
export declare const PROVES_TESTS_FEATURE: "task.provesTests.v1";
/** Requirement kinds (Batch B2): a worker that lists this parses a coding plan claim's `kind` and `kindReason`; the planner is asked to tag its requirements only from such a worker (an older one's strict plan parser would refuse a plan that carried them). */
export declare const REQUIREMENT_KINDS_FEATURE: "task.requirementKinds.v1";
/** DEEP-CHECK-1220 Issue 2: the worker's plan parser knows the `run-inclusion` and `placement` kinds. A planning prompt asks for them only of a worker that lists this (`withoutNewRequirementKindsText`). */
export declare const REQUIREMENT_KINDS_V2_FEATURE: "task.requirementKinds.v2";
/** The whole dry run, all checks together, may take this long; a check the budget cannot start is "not-run". */
export declare const PLAN_DRY_RUN_TOTAL_BUDGET_MS = 120000;
/**
 * A check's result on the unchanged code. `passed`: exit 0. `failed`: it ran and said no. `broken`: it could not say anything (program missing or not executable, a
 * grep or shell usage error, a syntax error, killed by a signal, out of time or memory). `not-run`: AgentX did not run it (budget, cancel, or the sandbox could not start). `not-checked`: its result would depend on installed dependencies or tools the
 * sandbox does not have (only built-in file checks and plain grep or test are tried), so AgentX did not try it and nothing is concluded from it.
 */
export declare const PLAN_DRY_RUN_CLASSES: readonly ["passed", "failed", "broken", "not-run", "not-checked"];
export type PlanDryRunClass = (typeof PLAN_DRY_RUN_CLASSES)[number];
/** Why the worker did not try the checks at all; fixed codes, never text from a command or an error. */
export declare const PLAN_DRY_RUN_UNAVAILABLE_REASONS: readonly ["sandbox-not-configured", "sandbox-unavailable", "source-unavailable", "cancelled", "internal-error"];
export type PlanDryRunUnavailableReason = (typeof PLAN_DRY_RUN_UNAVAILABLE_REASONS)[number];
export declare const PLAN_DRY_RUN_SCHEMA_VERSION: "workflow-plan-dry-run/v1";
/**
 * What a planning run reports (as a progress event's `planDryRun` member) about the proposed checks: per check the digest of the command that ran, a class and a
 * duration, and nothing else. No output, no exit code and no message leaves the worker. `planSha256` is the digest of the exact plan text the worker uploaded, so
 * the control plane accepts the report only for that plan; each check is attributed by `commandSha256` (the digest of its folder, program and arguments), so the
 * control plane matches it to its own proposed check whatever the numbering.
 */
export declare const PlanDryRunReportSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    schemaVersion: z.ZodLiteral<"workflow-plan-dry-run/v1">;
    status: z.ZodLiteral<"COMPLETE">;
    planSha256: z.ZodString;
    checks: z.ZodArray<z.ZodObject<{
        commandSha256: z.ZodString;
        class: z.ZodEnum<{
            failed: "failed";
            passed: "passed";
            broken: "broken";
            "not-run": "not-run";
            "not-checked": "not-checked";
        }>;
        durationMs: z.ZodNumber;
    }, z.core.$strict>>;
    totalMs: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    schemaVersion: z.ZodLiteral<"workflow-plan-dry-run/v1">;
    status: z.ZodLiteral<"UNAVAILABLE">;
    planSha256: z.ZodString;
    reason: z.ZodEnum<{
        cancelled: "cancelled";
        "sandbox-not-configured": "sandbox-not-configured";
        "sandbox-unavailable": "sandbox-unavailable";
        "source-unavailable": "source-unavailable";
        "internal-error": "internal-error";
    }>;
}, z.core.$strict>], "status">;
export type PlanDryRunReport = z.infer<typeof PlanDryRunReportSchema>;
/** The digest a dry-run report names a check by: its folder, program and arguments (the label and the timeout do not change what runs). */
export declare function planDryRunCommandSha256(command: {
    cwd: string;
    executable: string;
    args: readonly string[];
}): string;
/** The field on /ping that carries WORKER_INVOCATION_FEATURES; absent on a worker built before it. */
export declare const WORKER_PING_FEATURES_FIELD = "invocationFeatures";
/** The model as a build with `features` can parse it: the thinking level only where it is listed. */
export declare function modelSelectionFor(model: ModelSelection, features: readonly string[]): ModelSelection;
/**
 * What the code and security reviewers are told about the checks: the checks AgentX ran on the change (labels and
 * commands as text, shown to reviewers as untrusted data), or that the change is review only, with the plan's reason.
 * At most the project's required (64) and optional (20) checks plus the plan's proposed ones.
 */
export declare const WorkflowReviewChecksSchema: z.ZodObject<{
    reviewOnly: z.ZodBoolean;
    checks: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        command: z.ZodString;
    }, z.core.$strict>>;
    noneReason: z.ZodOptional<z.ZodString>;
    rerun: z.ZodOptional<z.ZodArray<z.ZodObject<{
        command: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
        }>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type WorkflowReviewChecks = z.infer<typeof WorkflowReviewChecksSchema>;
/**
 * The coding plan the owner approved, as the reviewers read it: its Markdown copy (with AgentX's recommended answers),
 * cut to fit, and the digest of the approved artifact. Shown to reviewers as untrusted data.
 */
export declare const WorkflowReviewPlanSchema: z.ZodObject<{
    markdown: z.ZodString;
    sha256: z.ZodString;
    e2eIntent: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        requestedTargetIds: z.ZodArray<z.ZodString>;
        portableOperationRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            operationId: z.ZodString;
            applicationId: z.ZodString;
            requestedTargetIds: z.ZodArray<z.ZodString>;
            packageExportSubpath: z.ZodString;
            moduleSpecifier: z.ZodString;
            callableSelector: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"default">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"named">;
                exportName: z.ZodString;
            }, z.core.$strict>], "kind">;
        }, z.core.$strict>>>;
        mockFixtureRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            componentId: z.ZodString;
            requestedTargetId: z.ZodString;
            operationId: z.ZodString;
            sourcePath: z.ZodString;
            sourceSha256: z.ZodString;
        }, z.core.$strict>>>;
        accountContextRefs: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            sourcePath: z.ZodString;
            sourceSha256: z.ZodString;
        }, z.core.$strict>>;
        scenarios: z.ZodArray<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
            scenarioId: string;
            requirementId: string;
            requestedTargetIds: string[];
            required: boolean;
            accountProfileId: string;
            minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
            requiredRealComponentIds: string[];
            steps: ({
                kind: "choose-file";
                fixtureFileId: string;
            } | {
                kind: "set-permission";
                permission: string;
                value: "deny" | "reset" | "grant";
            } | {
                kind: "restart-app";
            } | {
                kind: "deep-link";
                path: string;
            } | {
                kind: "swipe";
                direction: "up" | "down" | "left" | "right";
            } | {
                kind: "tap";
                testId: string;
            } | {
                kind: "launch-app";
            } | {
                kind: "inspect-contract";
                operationId: string;
            } | {
                kind: "invoke-contract";
                operationId: string;
                input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "request";
                requestId: string;
                path: string;
                method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "agent";
                goal: string;
                maxActions: number;
            } | {
                kind: "click";
                testId: string;
            } | {
                kind: "fill";
                testId: string;
                value: string;
            } | {
                kind: "navigate";
                path: string;
            })[];
            assertions: ({
                kind: "text";
                testId: string;
                equals: string;
            } | {
                kind: "visible";
                testId: string;
                equals: boolean;
            } | {
                kind: "csv";
                downloadName: string;
                columns: string[];
                rows: string[][];
            } | {
                kind: "http-status";
                path: string;
                method: "GET" | "POST";
                equals: number;
            } | {
                kind: "json";
                responseId: string;
                schemaRef: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "state";
                probeId: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
                pollTimeoutMs: number;
            } | {
                kind: "file";
                fixtureRootId: string;
                relativePath: string;
                sha256: string;
            })[];
            sessionPath?: "a" | "b" | "c" | undefined;
            role?: string | undefined;
        }, unknown>>>;
        semanticExportDeltas: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            operationId: z.ZodString;
            requestedTargetIds: z.ZodArray<z.ZodString>;
            expectedExportNames: z.ZodArray<z.ZodString>;
            reason: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        schemaVersion: z.ZodLiteral<2>;
        requestedTargetIds: z.ZodArray<z.ZodString>;
        portableOperationRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            operationId: z.ZodString;
            applicationId: z.ZodString;
            requestedTargetIds: z.ZodArray<z.ZodString>;
            packageExportSubpath: z.ZodString;
            moduleSpecifier: z.ZodString;
            callableSelector: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"default">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"named">;
                exportName: z.ZodString;
            }, z.core.$strict>], "kind">;
        }, z.core.$strict>>>;
        mockFixtureRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            componentId: z.ZodString;
            requestedTargetId: z.ZodString;
            operationId: z.ZodString;
            sourcePath: z.ZodString;
            sourceSha256: z.ZodString;
        }, z.core.$strict>>>;
        accountContextRefs: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            sourcePath: z.ZodString;
            sourceSha256: z.ZodString;
        }, z.core.$strict>>;
        scenarios: z.ZodArray<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
            scenarioId: string;
            requirementId: string;
            requestedTargetIds: string[];
            required: boolean;
            accountProfileId: string;
            minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
            requiredRealComponentIds: string[];
            steps: ({
                kind: "choose-file";
                fixtureFileId: string;
            } | {
                kind: "set-permission";
                permission: string;
                value: "deny" | "reset" | "grant";
            } | {
                kind: "restart-app";
            } | {
                kind: "deep-link";
                path: string;
            } | {
                kind: "swipe";
                direction: "up" | "down" | "left" | "right";
            } | {
                kind: "tap";
                testId: string;
            } | {
                kind: "launch-app";
            } | {
                kind: "inspect-contract";
                operationId: string;
            } | {
                kind: "invoke-contract";
                operationId: string;
                input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "request";
                requestId: string;
                path: string;
                method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "agent";
                goal: string;
                maxActions: number;
            } | {
                kind: "click";
                testId: string;
            } | {
                kind: "fill";
                testId: string;
                value: string;
            } | {
                kind: "navigate";
                path: string;
            })[];
            assertions: ({
                kind: "text";
                testId: string;
                equals: string;
            } | {
                kind: "visible";
                testId: string;
                equals: boolean;
            } | {
                kind: "csv";
                downloadName: string;
                columns: string[];
                rows: string[][];
            } | {
                kind: "http-status";
                path: string;
                method: "GET" | "POST";
                equals: number;
            } | {
                kind: "json";
                responseId: string;
                schemaRef: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "state";
                probeId: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
                pollTimeoutMs: number;
            } | {
                kind: "file";
                fixtureRootId: string;
                relativePath: string;
                sha256: string;
            })[];
            sessionPath?: "a" | "b" | "c" | undefined;
            role?: string | undefined;
        }, unknown>>>;
        semanticExportDeltas: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            operationId: z.ZodString;
            requestedTargetIds: z.ZodArray<z.ZodString>;
            expectedExportNames: z.ZodArray<z.ZodString>;
            reason: z.ZodString;
        }, z.core.$strict>>;
        applicationRuntimeRefs: z.ZodArray<z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            recipeDigest: z.ZodString;
            sourceRefs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>>;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
        }, z.core.$strict>>;
        unavailableTargetRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            accountProfileId: z.ZodString;
            sourceRefs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        runtimeAccountRefs: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            revision: z.ZodNumber;
            definitionDigest: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>], "schemaVersion">>;
}, z.core.$strict>;
export type WorkflowReviewPlan = z.infer<typeof WorkflowReviewPlanSchema>;
/**
 * The plan the owner approved, for the coding stage's conversation compaction (worker/src/compaction.ts): the Markdown copy the broker rendered (with the owner's answers) and its
 * digest, plus the owner's own plan-review instructions. The worker keeps the plan's key facts in every summary of a long coding run, and reads them from here, never from the
 * prompt text, which holds teammates' replies and page comments. Coding operations only. Sent only to a worker whose /ping lists "task.workflowApprovedPlan.v1"; an older worker is
 * sent the run without it and its summaries carry no plan.
 */
export declare const WorkflowApprovedPlanSchema: z.ZodObject<{
    markdown: z.ZodString;
    sha256: z.ZodString;
    ownerInstructions: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type WorkflowApprovedPlan = z.infer<typeof WorkflowApprovedPlanSchema>;
/** The most owner-approved PR feedback findings the reviewers are shown, and the most bytes they take as JSON. */
export declare const WORKFLOW_REVIEW_FEEDBACK_MAX = 20;
export declare const WORKFLOW_REVIEW_FEEDBACK_MAX_BYTES = 32768;
/**
 * The fixes the owner approved from pull request feedback since the plan, as the reviewers read them: each approved
 * finding's proposed fix (its summary and file changes) and the owner's note on that decision. Shown to reviewers as
 * untrusted data, with the rule that these changes supersede the plan where they differ.
 */
export declare const WorkflowReviewFeedbackSchema: z.ZodArray<z.ZodObject<{
    summary: z.ZodString;
    fileChanges: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        path: z.ZodString;
        change: z.ZodString;
    }, z.core.$strict>>;
    ownerNote: z.ZodOptional<z.ZodString>;
}, z.core.$strict>>;
export type WorkflowReviewFeedback = z.infer<typeof WorkflowReviewFeedbackSchema>;
/** The most characters of the request, and of the summarised check results, a reviewer is shown. */
export declare const WORKFLOW_REVIEW_REQUEST_MAX_CHARS = 4000;
export declare const WORKFLOW_REVIEW_CHECK_OUTPUT_MAX_CHARS = 6000;
/**
 * What a reviewer is given beside the diff so it can judge the change against what was asked and against what ran (research: a judge without the request or the results is the weak setting): the task's own request text, a summary of
 * the check results and test output (size-capped), and, in a follow-up round, the blocking findings of the round before to check one by one. All of it is shown as untrusted data, never as instructions. Review operations only. Sent only
 * to a worker whose /ping lists "task.workflowReviewContext.v1"; an older worker is sent the review without it.
 */
export declare const WorkflowReviewContextSchema: z.ZodObject<{
    request: z.ZodOptional<z.ZodString>;
    checkOutput: z.ZodOptional<z.ZodString>;
    earlier: z.ZodOptional<z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>;
        text: z.ZodString;
        file: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>;
    securityTier: z.ZodOptional<z.ZodObject<{
        level: z.ZodEnum<{
            light: "light";
            normal: "normal";
            full: "full";
        }>;
        reason: z.ZodString;
    }, z.core.$strict>>;
    browserEvidence: z.ZodOptional<z.ZodObject<{
        notRun: z.ZodOptional<z.ZodString>;
        pages: z.ZodArray<z.ZodObject<{
            route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
            status: z.ZodEnum<{
                not_run: "not_run";
                shown: "shown";
            }>;
            note: z.ZodOptional<z.ZodString>;
            consoleErrors: z.ZodOptional<z.ZodObject<{
                before: z.ZodNumber;
                after: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        images: z.ZodOptional<z.ZodArray<z.ZodObject<{
            route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
            side: z.ZodEnum<{
                before: "before";
                after: "after";
            }>;
            jpegBase64: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkflowReviewContext = z.infer<typeof WorkflowReviewContextSchema>;
/** The owner's review retry note, bounded like the canonical task instruction and shown only as untrusted reviewer context. */
export declare const WorkflowReviewNoteSchema: z.ZodString;
export type WorkflowReviewNote = z.infer<typeof WorkflowReviewNoteSchema>;
/**
 * The most bytes of rendered run input and earlier reports one agent step is given, and of its instructions. An
 * invocation is stored inline in the DynamoDB outbox item (400 KB, `OutboxRecordBase.invocation` in broker/aws/lambda.ts)
 * and the worker refuses a body over 1 MiB, so both together stay well under the item limit. Task 22 shortens reports
 * (and the run input's context) to fit; it never relies on a larger payload.
 */
export declare const AGENT_STEP_INPUTS_MAX_BYTES = 262144;
export declare const AGENT_STEP_INSTRUCTIONS_MAX_BYTES = 65536;
/** The longest a step may run: the check step's 240 minutes. */
export declare const AGENT_STEP_TIMEOUT_MAX_MS: number;
/** A skill an agent step may read, pinned to the digest the agent version was published with. */
export declare const AgentStepSkillSchema: z.ZodObject<{
    skillId: z.ZodString;
    digest: z.ZodString;
}, z.core.$strict>;
/**
 * What the recipe adds to one operation of a coding task (`kind: "coding"`: the step's tools, skills, time limit and
 * instruction section) or what one step of an agent-step run is (`kind: "agent"`). Sent only to a worker that lists
 * `task.agentStep` (and, for the agent kind, `task.agentRun`).
 */
export declare const AgentStepPayloadSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>;
    tools: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        find: "find";
        edit: "edit";
        read: "read";
        write: "write";
        bash: "bash";
        grep: "grep";
        ls: "ls";
    }>>>;
    skills: z.ZodOptional<z.ZodArray<z.ZodObject<{
        skillId: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>>>;
    timeoutMs: z.ZodOptional<z.ZodNumber>;
    promptSection: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodString>>;
    agentId: z.ZodUnion<readonly [z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>, z.ZodString]>;
    stepId: z.ZodString;
    kind: z.ZodLiteral<"coding">;
}, z.core.$strict>, z.ZodObject<{
    version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>;
    instructions: z.ZodString;
    workspace: z.ZodEnum<{
        none: "none";
        read: "read";
    }>;
    inputs: z.ZodPipe<z.ZodString, z.ZodString>;
    timeoutMs: z.ZodOptional<z.ZodNumber>;
    skills: z.ZodOptional<z.ZodArray<z.ZodObject<{
        skillId: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>>>;
    resultContract: z.ZodOptional<z.ZodObject<{
        branches: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            description: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    checkout: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        pullRequest: z.ZodNumber;
        headSha: z.ZodString;
    }, z.core.$strict>>>;
    agentId: z.ZodUnion<readonly [z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>, z.ZodString]>;
    stepId: z.ZodString;
    kind: z.ZodLiteral<"agent">;
}, z.core.$strict>], "kind">;
export type AgentStepPayload = z.infer<typeof AgentStepPayloadSchema>;
/** The API a routed model speaks through the model proxy. */
export declare const MODEL_ROUTE_APIS: readonly ["anthropic-messages", "openai-responses", "openai-completions"];
/** Where one operation's model comes from: the proxy alias its key may call, the API it speaks, and the catalog entry for its limits and usage. */
export declare const ModelRouteSchema: z.ZodObject<{
    identity: z.ZodOptional<z.ZodObject<{
        provider: z.ZodLiteral<"openrouter">;
        sourceId: z.ZodString;
        connectionRevision: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    alias: z.ZodString;
    api: z.ZodEnum<{
        "anthropic-messages": "anthropic-messages";
        "openai-responses": "openai-responses";
        "openai-completions": "openai-completions";
    }>;
    catalog: z.ZodString;
    limits: z.ZodOptional<z.ZodObject<{
        contextWindow: z.ZodNumber;
        maxOutputTokens: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type InvocationModelRoute = z.infer<typeof ModelRouteSchema>;
/**
 * AI behaviour checks (PROMPT-CHECKS-DESIGN-1213): what a verification (CHECKS) run is asked to do for the plan's `promptChecks`, or, for a plan with none, to look for (`mode: "detect"`: the static detector reads the real diff, and the project's own golden
 * file of an earlier task supplies guard cases). The cases, the runner and their digest are the approved plan's (the broker computes the digest; the worker recomputes it and refuses a payload whose digest differs). `access` is what the broker
 * learned of the project's own AI source: the product row the app's calls go to, the whole-stage hold (keyed to the plan's digest, never to a stored spend approval), and the judges offered (the task's own model routes). Absent: the run says
 * why it cannot happen (`notRun`), never a block. Verification (checks) mode only; sent only to a worker whose /ping lists "task.promptChecks.v1" (the dispatcher drops it for an older one, and the checks then read "Couldn't check").
 */
export declare const PromptChecksPayloadSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        run: "run";
        detect: "detect";
    }>;
    pass: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    digest: z.ZodOptional<z.ZodString>;
    checks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        proves: z.ZodArray<z.ZodString>;
        role: z.ZodEnum<{
            proves: "proves";
            guards: "guards";
        }>;
        input: z.ZodString;
        source: z.ZodEnum<{
            drafted: "drafted";
            project_eval: "project_eval";
            golden_file: "golden_file";
        }>;
        sourceRef: z.ZodOptional<z.ZodString>;
        rules: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"rubric">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"contains">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"not_contains">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"regex">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"json_valid">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"max_chars">;
            max: z.ZodNumber;
        }, z.core.$strict>], "kind">>;
    }, z.core.$strict>>>;
    runner: z.ZodOptional<z.ZodObject<{
        command: z.ZodArray<z.ZodString>;
        cwd: z.ZodOptional<z.ZodString>;
        file: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    only: z.ZodOptional<z.ZodArray<z.ZodString>>;
    notRun: z.ZodOptional<z.ZodEnum<{
        not_connected: "not_connected";
        timed_out: "timed_out";
        app_did_not_start: "app_did_not_start";
        checks_failed: "checks_failed";
        stopped: "stopped";
        no_ai_key: "no_ai_key";
        budget_not_held: "budget_not_held";
        provider_unavailable: "provider_unavailable";
        runner_missing: "runner_missing";
        runner_wrote_nothing: "runner_wrote_nothing";
        judge_unavailable: "judge_unavailable";
        model_not_known: "model_not_known";
        not_the_approved_checks: "not_the_approved_checks";
        no_fresh_sandbox: "no_fresh_sandbox";
        passes_used: "passes_used";
        no_install_recipe: "no_install_recipe";
    }>>;
    spentMicros: z.ZodOptional<z.ZodNumber>;
    access: z.ZodOptional<z.ZodObject<{
        row: z.ZodEnum<{
            bedrock: "bedrock";
            anthropic: "anthropic";
            openai: "openai";
            endpoint: "endpoint";
            openrouter: "openrouter";
            gemini: "gemini";
            vertex: "vertex";
        }>;
        runsOn: z.ZodString;
        hold: z.ZodObject<{
            company: z.ZodString;
            project: z.ZodString;
            selection: z.ZodString;
            inputsDigest: z.ZodString;
            maxCalls: z.ZodNumber;
            maxCostMicros: z.ZodNumber;
            claim: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        judges: z.ZodArray<z.ZodObject<{
            model: z.ZodString;
            modelRoute: z.ZodObject<{
                identity: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodLiteral<"openrouter">;
                    sourceId: z.ZodString;
                    connectionRevision: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
                alias: z.ZodString;
                api: z.ZodEnum<{
                    "anthropic-messages": "anthropic-messages";
                    "openai-responses": "openai-responses";
                    "openai-completions": "openai-completions";
                }>;
                catalog: z.ZodString;
                limits: z.ZodOptional<z.ZodObject<{
                    contextWindow: z.ZodNumber;
                    maxOutputTokens: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
            keySlot: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PromptChecksPayload = z.infer<typeof PromptChecksPayloadSchema>;
/**
 * SR-1: the second reviewer of a REVIEW operation: the models it may try, in order (each with the proxy route the broker chose for it, so it is called the way the broker checked), at most two names
 * (`SECOND_REVIEW_CANDIDATES_MAX`; the worker makes at most 3 tries in all). The key may call only the aliases the broker chose for these models and no others, and the proxy is configured with no router fallbacks (`litellmConfig` writes none and the guard refuses fallback fields in a request; checked by a test for Rovara's own config, and a deferred check for company sources), so the model named is the model that answers.
 */
export declare const SecondReviewerSchema: z.ZodObject<{
    candidates: z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>;
        modelRoute: z.ZodOptional<z.ZodObject<{
            identity: z.ZodOptional<z.ZodObject<{
                provider: z.ZodLiteral<"openrouter">;
                sourceId: z.ZodString;
                connectionRevision: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            alias: z.ZodString;
            api: z.ZodEnum<{
                "anthropic-messages": "anthropic-messages";
                "openai-responses": "openai-responses";
                "openai-completions": "openai-completions";
            }>;
            catalog: z.ZodString;
            limits: z.ZodOptional<z.ZodObject<{
                contextWindow: z.ZodNumber;
                maxOutputTokens: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        keySlot: z.ZodOptional<z.ZodLiteral<"second_review">>;
    }, z.core.$strict>>;
    context: z.ZodOptional<z.ZodEnum<{
        change_only: "change_only";
        same_as_first: "same_as_first";
    }>>;
}, z.core.$strict>;
export type SecondReviewerPayload = z.infer<typeof SecondReviewerSchema>;
/**
 * DR5: the design-review form of a PLAN_CRITIQUE operation (design-review-stage.md 3.2 and 3.10). The binding is small on purpose: it names each reviewer, the model key slot the broker minted for that reviewer alone, the packet digest
 * the broker built, and the model; the packets themselves (up to 400 KB each) are fetched from the broker by the worker, which then digests what it really sends. Reviewers resolve their model through the `plan_check` stage, so
 * the worker never picks one. `merge` is absent for the Light tier (a code-only merge). Nothing in a binding can set a tier, an approver, a cost or a mode.
 */
export declare const DesignReviewBindingSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    reviewers: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        keySlot: z.ZodString;
        packetDigest: z.ZodString;
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>;
        modelRoute: z.ZodOptional<z.ZodObject<{
            identity: z.ZodOptional<z.ZodObject<{
                provider: z.ZodLiteral<"openrouter">;
                sourceId: z.ZodString;
                connectionRevision: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            alias: z.ZodString;
            api: z.ZodEnum<{
                "anthropic-messages": "anthropic-messages";
                "openai-responses": "openai-responses";
                "openai-completions": "openai-completions";
            }>;
            catalog: z.ZodString;
            limits: z.ZodOptional<z.ZodObject<{
                contextWindow: z.ZodNumber;
                maxOutputTokens: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    baseCommits: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    merge: z.ZodOptional<z.ZodObject<{
        keySlot: z.ZodString;
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>;
        modelRoute: z.ZodOptional<z.ZodObject<{
            identity: z.ZodOptional<z.ZodObject<{
                provider: z.ZodLiteral<"openrouter">;
                sourceId: z.ZodString;
                connectionRevision: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            alias: z.ZodString;
            api: z.ZodEnum<{
                "anthropic-messages": "anthropic-messages";
                "openai-responses": "openai-responses";
                "openai-completions": "openai-completions";
            }>;
            catalog: z.ZodString;
            limits: z.ZodOptional<z.ZodObject<{
                contextWindow: z.ZodNumber;
                maxOutputTokens: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        prompt: z.ZodObject<{
            id: z.ZodString;
            version: z.ZodNumber;
            text: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DesignReviewBinding = z.infer<typeof DesignReviewBindingSchema>;
/** Broker-created task context, never a client choice or permission to fallback. */
export declare const TaskModelPolicyBindingSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    companyRevision: z.ZodNumber;
    recipeDigest: z.ZodString;
}, z.core.$strict>;
export type TaskModelPolicyBinding = z.infer<typeof TaskModelPolicyBindingSchema>;
/** A worker must match the binding before using a server-authorized replacement. No credentials are carried. */
export declare const TaskModelFallbackAuthorizationSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    binding: z.ZodObject<{
        version: z.ZodLiteral<1>;
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        companyRevision: z.ZodNumber;
        recipeDigest: z.ZodString;
    }, z.core.$strict>;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
    }, z.core.$strict>;
    modelRoute: z.ZodOptional<z.ZodObject<{
        identity: z.ZodOptional<z.ZodObject<{
            provider: z.ZodLiteral<"openrouter">;
            sourceId: z.ZodString;
            connectionRevision: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        alias: z.ZodString;
        api: z.ZodEnum<{
            "anthropic-messages": "anthropic-messages";
            "openai-responses": "openai-responses";
            "openai-completions": "openai-completions";
        }>;
        catalog: z.ZodString;
        limits: z.ZodOptional<z.ZodObject<{
            contextWindow: z.ZodNumber;
            maxOutputTokens: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    sourcesRevision: z.ZodNumber;
}, z.core.$strict>;
export type TaskModelFallbackAuthorization = z.infer<typeof TaskModelFallbackAuthorizationSchema>;
export declare const TaskModelFallbackRequestSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    binding: z.ZodObject<{
        version: z.ZodLiteral<1>;
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        companyRevision: z.ZodNumber;
        recipeDigest: z.ZodString;
    }, z.core.$strict>;
    reason: z.ZodEnum<{
        unavailable: "unavailable";
        limit: "limit";
        model: "model";
        revoked: "revoked";
        missing_key: "missing_key";
    }>;
    failedModel: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    environmentFallback: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TaskModelFallbackRequest = z.infer<typeof TaskModelFallbackRequestSchema>;
export declare const WorkerInvocationSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"project-setup-smoke">;
    payload: z.ZodObject<{
        domain: z.ZodLiteral<"project-setup-source-interface/v1">;
        setupExecutionId: z.ZodString;
        subjectId: z.ZodString;
        approvalRevision: z.ZodNumber;
        transportCorrelationId: z.ZodString;
        executionRef: z.ZodObject<{
            key: z.ZodString;
            sha256: z.ZodString;
            byteLength: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"prepare">;
    payload: z.ZodObject<{
        project: z.ZodPreprocess<z.ZodObject<{
            name: z.ZodString;
            revision: z.ZodNumber;
            repositories: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                url: z.ZodString;
                path: z.ZodString;
                defaultBranch: z.ZodString;
                credentialRef: z.ZodString;
                codeBuildGates: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    projectName: z.ZodString;
                    timeoutMinutes: z.ZodNumber;
                }, z.core.$strict>>>;
                externalChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    provider: z.ZodString;
                    name: z.ZodString;
                    reference: z.ZodString;
                    timeoutMinutes: z.ZodNumber;
                }, z.core.$strict>>>;
                installationId: z.ZodOptional<z.ZodNumber>;
                githubRepositoryId: z.ZodOptional<z.ZodNumber>;
                role: z.ZodOptional<z.ZodEnum<{
                    code: "code";
                    meta: "meta";
                }>>;
                alsoCode: z.ZodOptional<z.ZodBoolean>;
                host: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"github">;
                    installationId: z.ZodOptional<z.ZodNumber>;
                    repositoryId: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodString;
                    provider: z.ZodOptional<z.ZodString>;
                    ref: z.ZodOptional<z.ZodString>;
                    installationId: z.ZodOptional<z.ZodNumber>;
                    repositoryId: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>]>>;
            }, z.core.$strict>>;
            setup: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            readiness: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            devcontainer: z.ZodOptional<z.ZodObject<{
                repository: z.ZodString;
                configPath: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            network: z.ZodOptional<z.ZodObject<{
                allowedDomains: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
            }, z.core.$strict>>;
            registries: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodType<{
                kind: "codeartifact";
                name: string;
                format: "npm" | "maven" | "pypi";
                domain: string;
                domainOwner: string;
                repository: string;
                region: string;
                scope?: string | undefined;
            }, unknown, z.core.$ZodTypeInternals<{
                kind: "codeartifact";
                name: string;
                format: "npm" | "maven" | "pypi";
                domain: string;
                domainOwner: string;
                repository: string;
                region: string;
                scope?: string | undefined;
            }, unknown>>>, unknown>>;
            orchestratorInstructions: z.ZodString;
            models: z.ZodOptional<z.ZodObject<{
                default: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                    label: z.ZodOptional<z.ZodString>;
                    lastCheck: z.ZodOptional<z.ZodObject<{
                        status: z.ZodEnum<{
                            ok: "ok";
                            failed: "failed";
                            unchecked: "unchecked";
                        }>;
                        class: z.ZodOptional<z.ZodEnum<{
                            unknown: "unknown";
                            "limit-or-rate-limited": "limit-or-rate-limited";
                            "key-rejected": "key-rejected";
                            "model-not-found": "model-not-found";
                            unreachable: "unreachable";
                            "request-rejected": "request-rejected";
                            "provider-outage": "provider-outage";
                            "secret-unreadable": "secret-unreadable";
                            "not-in-catalog": "not-in-catalog";
                        }>>;
                        checkedAt: z.ZodString;
                        acceptedReason: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
                approved: z.ZodArray<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                    label: z.ZodOptional<z.ZodString>;
                    lastCheck: z.ZodOptional<z.ZodObject<{
                        status: z.ZodEnum<{
                            ok: "ok";
                            failed: "failed";
                            unchecked: "unchecked";
                        }>;
                        class: z.ZodOptional<z.ZodEnum<{
                            unknown: "unknown";
                            "limit-or-rate-limited": "limit-or-rate-limited";
                            "key-rejected": "key-rejected";
                            "model-not-found": "model-not-found";
                            unreachable: "unreachable";
                            "request-rejected": "request-rejected";
                            "provider-outage": "provider-outage";
                            "secret-unreadable": "secret-unreadable";
                            "not-in-catalog": "not-in-catalog";
                        }>>;
                        checkedAt: z.ZodString;
                        acceptedReason: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            integrations: z.ZodOptional<z.ZodObject<{
                githubMcp: z.ZodOptional<z.ZodObject<{
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                connectors: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodDiscriminatedUnion<[z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"github">;
                    scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"linear">;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        teamId: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"jira">;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    identity: z.ZodOptional<z.ZodLiteral<"service">>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        cloudId: z.ZodGUID;
                        siteUrl: z.ZodOptional<z.ZodString>;
                        projectKey: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"asana">;
                    credentialRef: z.ZodString;
                    identity: z.ZodOptional<z.ZodLiteral<"service">>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectGid: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"mcp">;
                    endpoint: z.ZodString;
                    label: z.ZodString;
                    vendor: z.ZodString;
                    scopeNoun: z.ZodOptional<z.ZodString>;
                    permissionsHint: z.ZodOptional<z.ZodString>;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    auth: z.ZodOptional<z.ZodObject<{
                        header: z.ZodOptional<z.ZodString>;
                        prefix: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        values: z.ZodRecord<z.ZodString, z.ZodString>;
                    }, z.core.$strict>>;
                    bind: z.ZodOptional<z.ZodObject<{
                        required: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                        optional: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                    }, z.core.$strict>>;
                    itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    attributionKeys: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    scoping: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        mode: z.ZodLiteral<"credential">;
                        acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        mode: z.ZodLiteral<"ownership">;
                        itemNoun: z.ZodString;
                        itemNounPlural: z.ZodOptional<z.ZodString>;
                        references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
                        lookup: z.ZodObject<{
                            tool: z.ZodString;
                            argument: z.ZodString;
                            arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
                        }, z.core.$strict>;
                        field: z.ZodString;
                        equals: z.ZodString;
                        caseInsensitive: z.ZodOptional<z.ZodBoolean>;
                        parent: z.ZodOptional<z.ZodObject<{
                            field: z.ZodString;
                            maxDepth: z.ZodInt;
                        }, z.core.$strict>>;
                        maxLookups: z.ZodOptional<z.ZodInt>;
                        refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            tools: z.ZodArray<z.ZodString>;
                            arguments: z.ZodArray<z.ZodString>;
                            equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
                            message: z.ZodString;
                        }, z.core.$strict>>>;
                        require: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            tools: z.ZodArray<z.ZodString>;
                            argument: z.ZodString;
                            message: z.ZodString;
                        }, z.core.$strict>>>;
                        targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "mode">;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"sentry">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectSlug: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"datadog">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        tags: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"cloudwatch">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        region: z.ZodEnum<{
                            "us-east-1": "us-east-1";
                            "us-east-2": "us-east-2";
                            "us-west-1": "us-west-1";
                            "us-west-2": "us-west-2";
                            "af-south-1": "af-south-1";
                            "ap-east-1": "ap-east-1";
                            "ap-east-2": "ap-east-2";
                            "ap-south-1": "ap-south-1";
                            "ap-south-2": "ap-south-2";
                            "ap-northeast-1": "ap-northeast-1";
                            "ap-northeast-2": "ap-northeast-2";
                            "ap-northeast-3": "ap-northeast-3";
                            "ap-southeast-1": "ap-southeast-1";
                            "ap-southeast-2": "ap-southeast-2";
                            "ap-southeast-3": "ap-southeast-3";
                            "ap-southeast-4": "ap-southeast-4";
                            "ap-southeast-5": "ap-southeast-5";
                            "ap-southeast-6": "ap-southeast-6";
                            "ap-southeast-7": "ap-southeast-7";
                            "ca-central-1": "ca-central-1";
                            "ca-west-1": "ca-west-1";
                            "eu-central-1": "eu-central-1";
                            "eu-central-2": "eu-central-2";
                            "eu-west-1": "eu-west-1";
                            "eu-west-2": "eu-west-2";
                            "eu-west-3": "eu-west-3";
                            "eu-north-1": "eu-north-1";
                            "eu-south-1": "eu-south-1";
                            "eu-south-2": "eu-south-2";
                            "il-central-1": "il-central-1";
                            "me-central-1": "me-central-1";
                            "me-south-1": "me-south-1";
                            "mx-central-1": "mx-central-1";
                            "sa-east-1": "sa-east-1";
                            "cn-north-1": "cn-north-1";
                            "cn-northwest-1": "cn-northwest-1";
                            "us-gov-east-1": "us-gov-east-1";
                            "us-gov-west-1": "us-gov-west-1";
                        }>;
                        logGroupPrefixes: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        alarmNamePrefix: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"github-actions">;
                    scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"grafana">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        folderUids: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        datasourceUid: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"vercel">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectId: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"pagerduty">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        serviceIds: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>], "type">, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodString;
                }, z.core.$loose>]>>>;
            }, z.core.$strict>>;
            actionPolicy: z.ZodOptional<z.ZodObject<{
                rules: z.ZodArray<z.ZodObject<{
                    tool: z.ZodString;
                    connector: z.ZodOptional<z.ZodString>;
                    whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    outcome: z.ZodOptional<z.ZodEnum<{
                        allow: "allow";
                        ask: "ask";
                        deny: "deny";
                    }>>;
                    treatAs: z.ZodOptional<z.ZodEnum<{
                        read: "read";
                        create: "create";
                        change: "change";
                        destructive: "destructive";
                    }>>;
                    reason: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            developerTasks: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodDefault<z.ZodBoolean>;
                share: z.ZodDefault<z.ZodEnum<{
                    optional: "optional";
                    required: "required";
                }>>;
                shareMode: z.ZodDefault<z.ZodObject<{
                    default: z.ZodDefault<z.ZodEnum<{
                        view: "view";
                        continue: "continue";
                    }>>;
                    allowContinue: z.ZodDefault<z.ZodBoolean>;
                }, z.core.$strict>>;
                channelMembersMayUse: z.ZodDefault<z.ZodBoolean>;
                optionalWorkflowChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                    repo: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>>;
                e2eBaselineRound: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
            e2e: z.ZodOptional<z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                policyRevision: z.ZodNumber;
                executionMode: z.ZodLiteral<"trusted-scenarios">;
                baselineScenarioIds: z.ZodArray<z.ZodString>;
                targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"web">;
                    browser: z.ZodEnum<{
                        chromium: "chromium";
                        firefox: "firefox";
                        webkit: "webkit";
                    }>;
                    viewport: z.ZodObject<{
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"api">;
                    protocol: z.ZodLiteral<"http">;
                    originRef: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"mobile">;
                    os: z.ZodEnum<{
                        android: "android";
                        ios: "ios";
                    }>;
                    appId: z.ZodString;
                    deviceProfileId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"desktop">;
                    os: z.ZodEnum<{
                        linux: "linux";
                        macos: "macos";
                        windows: "windows";
                    }>;
                    driver: z.ZodEnum<{
                        electron: "electron";
                        native: "native";
                    }>;
                    appId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"contract">;
                    requestedTargetId: z.ZodString;
                    adapterProfileId: z.ZodString;
                }, z.core.$strict>], "kind">>;
                defaultSandboxProfileId: z.ZodString;
                fallback: z.ZodLiteral<"mock-unconnected">;
                modelRouteRevision: z.ZodNullable<z.ZodString>;
                capture: z.ZodObject<{
                    screenshots: z.ZodBoolean;
                    traces: z.ZodBoolean;
                    video: z.ZodBoolean;
                    downloads: z.ZodBoolean;
                    screenshotMode: z.ZodOptional<z.ZodEnum<{
                        failed: "failed";
                        all: "all";
                    }>>;
                    apiSamples: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>;
                limits: z.ZodObject<{
                    runTimeoutMs: z.ZodNumber;
                    startupTimeoutMs: z.ZodNumber;
                    preparationTimeoutMs: z.ZodNumber;
                    caseTimeoutMs: z.ZodNumber;
                    maxActionsPerCase: z.ZodNumber;
                    maxModelRequests: z.ZodNumber;
                    maxInputTokens: z.ZodNumber;
                    maxOutputTokens: z.ZodNumber;
                    maxSpendUsd: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            specTarget: z.ZodOptional<z.ZodObject<{
                where: z.ZodDefault<z.ZodEnum<{
                    meta_repo: "meta_repo";
                    code_repo: "code_repo";
                    pr_description: "pr_description";
                }>>;
                pathTemplate: z.ZodOptional<z.ZodString>;
                format: z.ZodDefault<z.ZodString>;
                templatePath: z.ZodOptional<z.ZodString>;
                when: z.ZodDefault<z.ZodEnum<{
                    always: "always";
                    features: "features";
                    medium_and_large: "medium_and_large";
                    on_request: "on_request";
                }>>;
                linkStyle: z.ZodDefault<z.ZodEnum<{
                    together: "together";
                    spec_first: "spec_first";
                }>>;
                checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            }, z.core.$strict>>;
            generalFakes: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodBoolean;
                services: z.ZodArray<z.ZodObject<{
                    variable: z.ZodString;
                    spec: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            afterMergeWatch: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodBoolean;
                windowMinutes: z.ZodOptional<z.ZodNumber>;
                environments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                revert: z.ZodOptional<z.ZodEnum<{
                    report_only: "report_only";
                    offer_revert: "offer_revert";
                }>>;
            }, z.core.$strict>>;
            promptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
                repo: z.ZodString;
                path: z.ZodString;
                kind: z.ZodEnum<{
                    function: "function";
                    file: "file";
                    variable: "variable";
                    decorator: "decorator";
                    yaml_key: "yaml_key";
                }>;
                symbol: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>>;
            origins: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
                checks: "checks";
                setup: "setup";
                sources: "sources";
                network: "network";
                repositories: "repositories";
                devcontainer: "devcontainer";
                knowledge: "knowledge";
                intake: "intake";
                specTarget: "specTarget";
                readiness: "readiness";
            }> & z.core.$partial, z.ZodEnum<{
                file: "file";
                agent: "agent";
                person: "person";
            }>>>;
        }, z.core.$strict>, unknown>;
        repositoryGrant: z.ZodString;
        checkout: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            pullRequest: z.ZodNumber;
            headSha: z.ZodString;
        }, z.core.$strict>>>;
        readOnly: z.ZodOptional<z.ZodLiteral<true>>;
        setupMode: z.ZodOptional<z.ZodLiteral<"best_effort">>;
        phase: z.ZodOptional<z.ZodEnum<{
            install: "install";
            clone: "clone";
        }>>;
        meta: z.ZodOptional<z.ZodObject<{
            repository: z.ZodObject<{
                name: z.ZodString;
                url: z.ZodString;
                path: z.ZodString;
                defaultBranch: z.ZodString;
                credentialRef: z.ZodString;
            }, z.core.$strict>;
            paths: z.ZodArray<z.ZodString>;
            commit: z.ZodString;
        }, z.core.$strict>>;
        registries: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            kind: z.ZodEnum<{
                npm: "npm";
                codeartifact: "codeartifact";
                maven: "maven";
                pypi: "pypi";
            }>;
            format: z.ZodEnum<{
                npm: "npm";
                maven: "maven";
                pypi: "pypi";
            }>;
            url: z.ZodString;
            scope: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        registriesWithheld: z.ZodOptional<z.ZodLiteral<true>>;
        egressPolicy: z.ZodOptional<z.ZodObject<{
            phase: z.ZodEnum<{
                open: "open";
                restricted: "restricted";
            }>;
            hosts: z.ZodArray<z.ZodString>;
            blocked: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        savedEnv: z.ZodOptional<z.ZodObject<{
            repository: z.ZodString;
            digest: z.ZodString;
            testEnvRevision: z.ZodNumber;
            environmentKey: z.ZodString;
            taskTestEnvRevision: z.ZodNumber;
        }, z.core.$strict>>;
        pins: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>>;
        savedEnvBuild: z.ZodOptional<z.ZodObject<{
            jobId: z.ZodString;
            leaseToken: z.ZodOptional<z.ZodString>;
            reason: z.ZodEnum<{
                reset: "reset";
                stale: "stale";
                no_image: "no_image";
                key_changed: "key_changed";
                max_age: "max_age";
            }>;
            approved: z.ZodObject<{
                revision: z.ZodNumber;
                digest: z.ZodString;
            }, z.core.$strict>;
            repository: z.ZodString;
            environment: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repos: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodArray<z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        kind: z.ZodEnum<{
                            other: "other";
                            build: "build";
                            security: "security";
                            test: "test";
                            lint: "lint";
                            typecheck: "typecheck";
                            migration: "migration";
                            smoke: "smoke";
                        }>;
                        reportPath: z.ZodOptional<z.ZodString>;
                        coveragePath: z.ZodOptional<z.ZodString>;
                        sarifPath: z.ZodOptional<z.ZodString>;
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                roundBudgetMin: z.ZodNumber;
                selection: z.ZodObject<{
                    method: z.ZodEnum<{
                        full: "full";
                        coverage_map: "coverage_map";
                        import_graph: "import_graph";
                        declared: "declared";
                    }>;
                    declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        glob: z.ZodString;
                        tests: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>>;
                    alwaysRun: z.ZodArray<z.ZodString>;
                    fullSuiteOn: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    kind: z.ZodEnum<{
                        sagemaker_runtime: "sagemaker_runtime";
                        http: "http";
                        aws_api: "aws_api";
                    }>;
                    match: z.ZodObject<{
                        host: z.ZodOptional<z.ZodString>;
                        endpointName: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>;
                    mode: z.ZodEnum<{
                        auto: "auto";
                        mock: "mock";
                        preprod: "preprod";
                    }>;
                    preprod: z.ZodOptional<z.ZodObject<{
                        url: z.ZodOptional<z.ZodString>;
                        endpointArn: z.ZodOptional<z.ZodString>;
                        roleArn: z.ZodOptional<z.ZodString>;
                        region: z.ZodString;
                    }, z.core.$strict>>;
                    mock: z.ZodOptional<z.ZodObject<{
                        fixtureSetRef: z.ZodString;
                        schemaRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    kind: z.ZodEnum<{
                        identity: "identity";
                        email: "email";
                        search: "search";
                        other: "other";
                        stream: "stream";
                        queue: "queue";
                        database: "database";
                        cache: "cache";
                        object_store: "object_store";
                        cloud_api: "cloud_api";
                        model_endpoint: "model_endpoint";
                        http_api: "http_api";
                    }>;
                    family: z.ZodString;
                    found: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        path: z.ZodString;
                        line: z.ZodNumber;
                    }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>>;
                    usedBy: z.ZodArray<z.ZodEnum<{
                        unit: "unit";
                        e2e: "e2e";
                        integration: "integration";
                        app_boot: "app_boot";
                    }>>;
                    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"local">;
                        catalogId: z.ZodString;
                        config: z.ZodObject<{
                            database: z.ZodOptional<z.ZodString>;
                            user: z.ZodOptional<z.ZodString>;
                            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        substituteImage: z.ZodOptional<z.ZodObject<{
                            digest: z.ZodString;
                            catalogDigest: z.ZodString;
                            approvalRef: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"project_image">;
                        imageId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"emulated">;
                        catalogId: z.ZodString;
                        awsServices: z.ZodArray<z.ZodString>;
                        region: z.ZodString;
                        resources: z.ZodOptional<z.ZodObject<{
                            provider: z.ZodEnum<{
                                cloudformation: "cloudformation";
                                terraform: "terraform";
                                cdk: "cdk";
                            }>;
                            path: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"test_account">;
                        accountId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"vendor_test">;
                        accountId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">;
                    workingBacking: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"local">;
                        catalogId: z.ZodString;
                        config: z.ZodObject<{
                            database: z.ZodOptional<z.ZodString>;
                            user: z.ZodOptional<z.ZodString>;
                            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        substituteImage: z.ZodOptional<z.ZodObject<{
                            digest: z.ZodString;
                            catalogDigest: z.ZodString;
                            approvalRef: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"project_image">;
                        imageId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"emulated">;
                        catalogId: z.ZodString;
                        awsServices: z.ZodArray<z.ZodString>;
                        region: z.ZodString;
                        resources: z.ZodOptional<z.ZodObject<{
                            provider: z.ZodEnum<{
                                cloudformation: "cloudformation";
                                terraform: "terraform";
                                cdk: "cdk";
                            }>;
                            path: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">>;
                    fallback: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">>;
                    config: z.ZodOptional<z.ZodObject<{
                        endpointName: z.ZodOptional<z.ZodString>;
                        model: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            mode: z.ZodLiteral<"canned">;
                            origin: z.ZodEnum<{
                                recorded: "recorded";
                                hand_written: "hand_written";
                            }>;
                            fixtureSetRef: z.ZodString;
                            recordedOn: z.ZodOptional<z.ZodString>;
                            unmatched: z.ZodEnum<{
                                fail: "fail";
                                made_up: "made_up";
                            }>;
                        }, z.core.$strict>, z.ZodObject<{
                            mode: z.ZodLiteral<"stand_in">;
                            schema: z.ZodObject<{
                                response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                                request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                            }, z.core.$strict>;
                            memoryMiB: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            mode: z.ZodLiteral<"image">;
                            imageId: z.ZodString;
                            architecture: z.ZodEnum<{
                                arm64: "arm64";
                                x86_64: "x86_64";
                            }>;
                            memoryMiB: z.ZodNumber;
                            modelArchiveDigest: z.ZodOptional<z.ZodString>;
                        }, z.core.$strict>], "mode">>;
                    }, z.core.$strict>>;
                    connect: z.ZodObject<{
                        env: z.ZodArray<z.ZodObject<{
                            name: z.ZodString;
                            template: z.ZodString;
                        }, z.core.$strict>>;
                        hostAliases: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>;
                    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        lock: z.ZodOptional<z.ZodObject<{
                            version: z.ZodLiteral<1>;
                            hash: z.ZodString;
                            from: z.ZodArray<z.ZodString>;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        fixturePath: z.ZodString;
                    }, z.core.$strict>]>>;
                    reset: z.ZodEnum<{
                        fresh_per_round: "fresh_per_round";
                        between_checks: "between_checks";
                    }>;
                }, z.core.$strict>>>;
                data: z.ZodObject<{
                    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                    }, z.core.$strict>, z.ZodObject<{
                        fixturePath: z.ZodString;
                    }, z.core.$strict>]>>;
                    generator: z.ZodLiteral<"faker_seeded">;
                    seed: z.ZodNumber;
                }, z.core.$strict>;
                accounts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"seed_command">;
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"cognito_test_pool">;
                    userPoolId: z.ZodString;
                    region: z.ZodString;
                    roleArn: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"http_hook">;
                    createUrl: z.ZodString;
                    deleteUrl: z.ZodString;
                    tokenSecretName: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"registered">;
                    registryProfileId: z.ZodString;
                }, z.core.$strict>], "provisioner">>;
                prodDeny: z.ZodObject<{
                    accountIds: z.ZodArray<z.ZodString>;
                    hosts: z.ZodArray<z.ZodString>;
                    arnPrefixes: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                preview: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodEnum<{
                        cloudformation: "cloudformation";
                        terraform: "terraform";
                        cdk: "cdk";
                        script: "script";
                    }>;
                    stackTemplate: z.ZodString;
                    deployRoleArn: z.ZodString;
                    ttlHours: z.ZodNumber;
                    costCapUsdPerDay: z.ZodNumber;
                    fallbackTier: z.ZodEnum<{
                        ask: "ask";
                        sandbox: "sandbox";
                    }>;
                }, z.core.$strict>>;
                shared: z.ZodOptional<z.ZodObject<{
                    baseUrl: z.ZodString;
                    leaseScope: z.ZodEnum<{
                        env: "env";
                        account: "account";
                    }>;
                    dataNamespace: z.ZodLiteral<"task_prefix">;
                }, z.core.$strict>>;
                capture: z.ZodObject<{
                    screenshots: z.ZodEnum<{
                        failed: "failed";
                        all: "all";
                    }>;
                    video: z.ZodBoolean;
                    traces: z.ZodBoolean;
                }, z.core.$strict>;
            }, z.core.$strict>;
            commits: z.ZodRecord<z.ZodString, z.ZodString>;
            expectedKey: z.ZodString;
            detectorGlobs: z.ZodDefault<z.ZodArray<z.ZodString>>;
            secretNames: z.ZodDefault<z.ZodArray<z.ZodString>>;
            baseImageDigest: z.ZodString;
        }, z.core.$strict>>;
        setupProve: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodUnknown, z.ZodTransform<unknown, unknown>>, z.ZodObject<{
            jobId: z.ZodString;
            leaseToken: z.ZodOptional<z.ZodString>;
            proposalDigest: z.ZodString;
            environment: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repos: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodArray<z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        kind: z.ZodEnum<{
                            other: "other";
                            build: "build";
                            security: "security";
                            test: "test";
                            lint: "lint";
                            typecheck: "typecheck";
                            migration: "migration";
                            smoke: "smoke";
                        }>;
                        reportPath: z.ZodOptional<z.ZodString>;
                        coveragePath: z.ZodOptional<z.ZodString>;
                        sarifPath: z.ZodOptional<z.ZodString>;
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                roundBudgetMin: z.ZodNumber;
                selection: z.ZodObject<{
                    method: z.ZodEnum<{
                        full: "full";
                        coverage_map: "coverage_map";
                        import_graph: "import_graph";
                        declared: "declared";
                    }>;
                    declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        glob: z.ZodString;
                        tests: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>>;
                    alwaysRun: z.ZodArray<z.ZodString>;
                    fullSuiteOn: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    kind: z.ZodEnum<{
                        sagemaker_runtime: "sagemaker_runtime";
                        http: "http";
                        aws_api: "aws_api";
                    }>;
                    match: z.ZodObject<{
                        host: z.ZodOptional<z.ZodString>;
                        endpointName: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>;
                    mode: z.ZodEnum<{
                        auto: "auto";
                        mock: "mock";
                        preprod: "preprod";
                    }>;
                    preprod: z.ZodOptional<z.ZodObject<{
                        url: z.ZodOptional<z.ZodString>;
                        endpointArn: z.ZodOptional<z.ZodString>;
                        roleArn: z.ZodOptional<z.ZodString>;
                        region: z.ZodString;
                    }, z.core.$strict>>;
                    mock: z.ZodOptional<z.ZodObject<{
                        fixtureSetRef: z.ZodString;
                        schemaRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    kind: z.ZodEnum<{
                        identity: "identity";
                        email: "email";
                        search: "search";
                        other: "other";
                        stream: "stream";
                        queue: "queue";
                        database: "database";
                        cache: "cache";
                        object_store: "object_store";
                        cloud_api: "cloud_api";
                        model_endpoint: "model_endpoint";
                        http_api: "http_api";
                    }>;
                    family: z.ZodString;
                    found: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        path: z.ZodString;
                        line: z.ZodNumber;
                    }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>>;
                    usedBy: z.ZodArray<z.ZodEnum<{
                        unit: "unit";
                        e2e: "e2e";
                        integration: "integration";
                        app_boot: "app_boot";
                    }>>;
                    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"local">;
                        catalogId: z.ZodString;
                        config: z.ZodObject<{
                            database: z.ZodOptional<z.ZodString>;
                            user: z.ZodOptional<z.ZodString>;
                            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        substituteImage: z.ZodOptional<z.ZodObject<{
                            digest: z.ZodString;
                            catalogDigest: z.ZodString;
                            approvalRef: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"project_image">;
                        imageId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"emulated">;
                        catalogId: z.ZodString;
                        awsServices: z.ZodArray<z.ZodString>;
                        region: z.ZodString;
                        resources: z.ZodOptional<z.ZodObject<{
                            provider: z.ZodEnum<{
                                cloudformation: "cloudformation";
                                terraform: "terraform";
                                cdk: "cdk";
                            }>;
                            path: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"test_account">;
                        accountId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"vendor_test">;
                        accountId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">;
                    workingBacking: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"local">;
                        catalogId: z.ZodString;
                        config: z.ZodObject<{
                            database: z.ZodOptional<z.ZodString>;
                            user: z.ZodOptional<z.ZodString>;
                            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        substituteImage: z.ZodOptional<z.ZodObject<{
                            digest: z.ZodString;
                            catalogDigest: z.ZodString;
                            approvalRef: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"project_image">;
                        imageId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"emulated">;
                        catalogId: z.ZodString;
                        awsServices: z.ZodArray<z.ZodString>;
                        region: z.ZodString;
                        resources: z.ZodOptional<z.ZodObject<{
                            provider: z.ZodEnum<{
                                cloudformation: "cloudformation";
                                terraform: "terraform";
                                cdk: "cdk";
                            }>;
                            path: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">>;
                    fallback: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">>;
                    config: z.ZodOptional<z.ZodObject<{
                        endpointName: z.ZodOptional<z.ZodString>;
                        model: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            mode: z.ZodLiteral<"canned">;
                            origin: z.ZodEnum<{
                                recorded: "recorded";
                                hand_written: "hand_written";
                            }>;
                            fixtureSetRef: z.ZodString;
                            recordedOn: z.ZodOptional<z.ZodString>;
                            unmatched: z.ZodEnum<{
                                fail: "fail";
                                made_up: "made_up";
                            }>;
                        }, z.core.$strict>, z.ZodObject<{
                            mode: z.ZodLiteral<"stand_in">;
                            schema: z.ZodObject<{
                                response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                                request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                            }, z.core.$strict>;
                            memoryMiB: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            mode: z.ZodLiteral<"image">;
                            imageId: z.ZodString;
                            architecture: z.ZodEnum<{
                                arm64: "arm64";
                                x86_64: "x86_64";
                            }>;
                            memoryMiB: z.ZodNumber;
                            modelArchiveDigest: z.ZodOptional<z.ZodString>;
                        }, z.core.$strict>], "mode">>;
                    }, z.core.$strict>>;
                    connect: z.ZodObject<{
                        env: z.ZodArray<z.ZodObject<{
                            name: z.ZodString;
                            template: z.ZodString;
                        }, z.core.$strict>>;
                        hostAliases: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>;
                    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        lock: z.ZodOptional<z.ZodObject<{
                            version: z.ZodLiteral<1>;
                            hash: z.ZodString;
                            from: z.ZodArray<z.ZodString>;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        fixturePath: z.ZodString;
                    }, z.core.$strict>]>>;
                    reset: z.ZodEnum<{
                        fresh_per_round: "fresh_per_round";
                        between_checks: "between_checks";
                    }>;
                }, z.core.$strict>>>;
                data: z.ZodObject<{
                    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                    }, z.core.$strict>, z.ZodObject<{
                        fixturePath: z.ZodString;
                    }, z.core.$strict>]>>;
                    generator: z.ZodLiteral<"faker_seeded">;
                    seed: z.ZodNumber;
                }, z.core.$strict>;
                accounts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"seed_command">;
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"cognito_test_pool">;
                    userPoolId: z.ZodString;
                    region: z.ZodString;
                    roleArn: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"http_hook">;
                    createUrl: z.ZodString;
                    deleteUrl: z.ZodString;
                    tokenSecretName: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"registered">;
                    registryProfileId: z.ZodString;
                }, z.core.$strict>], "provisioner">>;
                prodDeny: z.ZodObject<{
                    accountIds: z.ZodArray<z.ZodString>;
                    hosts: z.ZodArray<z.ZodString>;
                    arnPrefixes: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                preview: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodEnum<{
                        cloudformation: "cloudformation";
                        terraform: "terraform";
                        cdk: "cdk";
                        script: "script";
                    }>;
                    stackTemplate: z.ZodString;
                    deployRoleArn: z.ZodString;
                    ttlHours: z.ZodNumber;
                    costCapUsdPerDay: z.ZodNumber;
                    fallbackTier: z.ZodEnum<{
                        ask: "ask";
                        sandbox: "sandbox";
                    }>;
                }, z.core.$strict>>;
                shared: z.ZodOptional<z.ZodObject<{
                    baseUrl: z.ZodString;
                    leaseScope: z.ZodEnum<{
                        env: "env";
                        account: "account";
                    }>;
                    dataNamespace: z.ZodLiteral<"task_prefix">;
                }, z.core.$strict>>;
                capture: z.ZodObject<{
                    screenshots: z.ZodEnum<{
                        failed: "failed";
                        all: "all";
                    }>;
                    video: z.ZodBoolean;
                    traces: z.ZodBoolean;
                }, z.core.$strict>;
            }, z.core.$strict>;
            commits: z.ZodRecord<z.ZodString, z.ZodString>;
        }, z.core.$strict>>>;
        evalHealth: z.ZodOptional<z.ZodObject<{
            requestId: z.ZodString;
            claimId: z.ZodString;
        }, z.core.$strict>>;
        evalGatewayUrl: z.ZodOptional<z.ZodString>;
        testServices: z.ZodOptional<z.ZodObject<{
            dependencies: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                kind: z.ZodEnum<{
                    identity: "identity";
                    email: "email";
                    search: "search";
                    other: "other";
                    stream: "stream";
                    queue: "queue";
                    database: "database";
                    cache: "cache";
                    object_store: "object_store";
                    cloud_api: "cloud_api";
                    model_endpoint: "model_endpoint";
                    http_api: "http_api";
                }>;
                family: z.ZodString;
                backing: z.ZodEnum<{
                    company: "company";
                    local: "local";
                    emulated: "emulated";
                    fake: "fake";
                }>;
                catalogId: z.ZodString;
                repository: z.ZodString;
                digest: z.ZodOptional<z.ZodString>;
                fake: z.ZodOptional<z.ZodObject<{
                    fixtureSetRef: z.ZodString;
                    unmatched: z.ZodLiteral<"fail">;
                }, z.core.$strict>>;
                company: z.ZodOptional<z.ZodObject<{
                    imageId: z.ZodString;
                    registry: z.ZodString;
                    repository: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>>;
                config: z.ZodObject<{
                    database: z.ZodOptional<z.ZodString>;
                    user: z.ZodOptional<z.ZodString>;
                    extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>;
                aliases: z.ZodArray<z.ZodString>;
                connect: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    template: z.ZodString;
                }, z.core.$strict>>;
                seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                    lock: z.ZodOptional<z.ZodObject<{
                        version: z.ZodLiteral<1>;
                        hash: z.ZodString;
                        from: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    fixturePath: z.ZodString;
                    sha256: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>]>>;
                reset: z.ZodEnum<{
                    fresh_per_round: "fresh_per_round";
                    between_checks: "between_checks";
                }>;
                aws: z.ZodOptional<z.ZodObject<{
                    services: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
                    region: z.ZodString;
                    resources: z.ZodOptional<z.ZodObject<{
                        provider: z.ZodEnum<{
                            cloudformation: "cloudformation";
                            terraform: "terraform";
                            cdk: "cdk";
                        }>;
                        path: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                neverBlock: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"task">;
    payload: z.ZodObject<{
        conversationId: z.ZodString;
        prompt: z.ZodString;
        conversationStarted: z.ZodOptional<z.ZodBoolean>;
        workflowMode: z.ZodOptional<z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
            REVIEW: "REVIEW";
            FEEDBACK_REVIEW: "FEEDBACK_REVIEW";
            CHECKS: "CHECKS";
            SETUP_DRAFT: "SETUP_DRAFT";
            SETUP_AGENT: "SETUP_AGENT";
            WIKI_BUILD: "WIKI_BUILD";
            SPEC_WRITE: "SPEC_WRITE";
        }>>;
        wikiBuild: z.ZodOptional<z.ZodObject<{
            limits: z.ZodObject<{
                pages: z.ZodNumber;
                budgetCents: z.ZodNumber;
                wallClockMin: z.ZodNumber;
                pageReserveCents: z.ZodNumber;
            }, z.core.$strict>;
            pins: z.ZodArray<z.ZodObject<{
                repo: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        setupAgent: z.ZodOptional<z.ZodObject<{
            limits: z.ZodObject<{
                commands: z.ZodNumber;
                sameStepTries: z.ZodNumber;
                wallClockMin: z.ZodNumber;
                budgetCents: z.ZodNumber;
                hostAsks: z.ZodNumber;
            }, z.core.$strict>;
            commits: z.ZodOptional<z.ZodArray<z.ZodObject<{
                repository: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>>>;
            carryOver: z.ZodOptional<z.ZodObject<{
                version: z.ZodLiteral<1>;
                fromRun: z.ZodString;
                endedAs: z.ZodEnum<{
                    infrastructure: "infrastructure";
                    proposed: "proposed";
                    attempts_used: "attempts_used";
                    time_used: "time_used";
                    budget_used: "budget_used";
                    hosts_waiting: "hosts_waiting";
                    stopped_by_person: "stopped_by_person";
                    needs_code_change: "needs_code_change";
                    changed_repository_files: "changed_repository_files";
                }>;
                proposal: z.ZodOptional<z.ZodString>;
                proposalCut: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                    sources: "sources";
                    devcontainer: "devcontainer";
                    all: "all";
                    knowledge: "knowledge";
                    intake: "intake";
                    testEnvironment: "testEnvironment";
                    specTarget: "specTarget";
                    browserEvidence: "browserEvidence";
                    promptLocations: "promptLocations";
                    foundNotUsed: "foundNotUsed";
                    notes: "notes";
                    extraCitations: "extraCitations";
                }>>>;
                journal: z.ZodObject<{
                    total: z.ZodNumber;
                    lines: z.ZodArray<z.ZodString>;
                    hosts: z.ZodArray<z.ZodObject<{
                        host: z.ZodString;
                        state: z.ZodEnum<{
                            refused: "refused";
                            approved: "approved";
                            open: "open";
                            blocked: "blocked";
                        }>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            environmentRun: z.ZodOptional<z.ZodObject<{
                reason: z.ZodEnum<{
                    first: "first";
                    again: "again";
                }>;
                ai: z.ZodOptional<z.ZodLiteral<"off">>;
                repos: z.ZodArray<z.ZodObject<{
                    repo: z.ZodString;
                    startedFrom: z.ZodEnum<{
                        record: "record";
                        none: "none";
                        draft: "draft";
                        scan: "scan";
                    }>;
                }, z.core.$strict>>;
                note: z.ZodOptional<z.ZodObject<{
                    text: z.ZodString;
                    sender: z.ZodString;
                }, z.core.$strict>>;
                testServices: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    repo: z.ZodString;
                    dependencies: z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strict>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        nightlyRun: z.ZodOptional<z.ZodObject<{
            slotId: z.ZodString;
            envRevision: z.ZodNumber;
            branch: z.ZodString;
            headSha: z.ZodString;
            environment: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repos: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodArray<z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        kind: z.ZodEnum<{
                            other: "other";
                            build: "build";
                            security: "security";
                            test: "test";
                            lint: "lint";
                            typecheck: "typecheck";
                            migration: "migration";
                            smoke: "smoke";
                        }>;
                        reportPath: z.ZodOptional<z.ZodString>;
                        coveragePath: z.ZodOptional<z.ZodString>;
                        sarifPath: z.ZodOptional<z.ZodString>;
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                roundBudgetMin: z.ZodNumber;
                selection: z.ZodObject<{
                    method: z.ZodEnum<{
                        full: "full";
                        coverage_map: "coverage_map";
                        import_graph: "import_graph";
                        declared: "declared";
                    }>;
                    declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        glob: z.ZodString;
                        tests: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>>;
                    alwaysRun: z.ZodArray<z.ZodString>;
                    fullSuiteOn: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    kind: z.ZodEnum<{
                        sagemaker_runtime: "sagemaker_runtime";
                        http: "http";
                        aws_api: "aws_api";
                    }>;
                    match: z.ZodObject<{
                        host: z.ZodOptional<z.ZodString>;
                        endpointName: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>;
                    mode: z.ZodEnum<{
                        auto: "auto";
                        mock: "mock";
                        preprod: "preprod";
                    }>;
                    preprod: z.ZodOptional<z.ZodObject<{
                        url: z.ZodOptional<z.ZodString>;
                        endpointArn: z.ZodOptional<z.ZodString>;
                        roleArn: z.ZodOptional<z.ZodString>;
                        region: z.ZodString;
                    }, z.core.$strict>>;
                    mock: z.ZodOptional<z.ZodObject<{
                        fixtureSetRef: z.ZodString;
                        schemaRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    kind: z.ZodEnum<{
                        identity: "identity";
                        email: "email";
                        search: "search";
                        other: "other";
                        stream: "stream";
                        queue: "queue";
                        database: "database";
                        cache: "cache";
                        object_store: "object_store";
                        cloud_api: "cloud_api";
                        model_endpoint: "model_endpoint";
                        http_api: "http_api";
                    }>;
                    family: z.ZodString;
                    found: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        path: z.ZodString;
                        line: z.ZodNumber;
                    }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>>;
                    usedBy: z.ZodArray<z.ZodEnum<{
                        unit: "unit";
                        e2e: "e2e";
                        integration: "integration";
                        app_boot: "app_boot";
                    }>>;
                    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"local">;
                        catalogId: z.ZodString;
                        config: z.ZodObject<{
                            database: z.ZodOptional<z.ZodString>;
                            user: z.ZodOptional<z.ZodString>;
                            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        substituteImage: z.ZodOptional<z.ZodObject<{
                            digest: z.ZodString;
                            catalogDigest: z.ZodString;
                            approvalRef: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"project_image">;
                        imageId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"emulated">;
                        catalogId: z.ZodString;
                        awsServices: z.ZodArray<z.ZodString>;
                        region: z.ZodString;
                        resources: z.ZodOptional<z.ZodObject<{
                            provider: z.ZodEnum<{
                                cloudformation: "cloudformation";
                                terraform: "terraform";
                                cdk: "cdk";
                            }>;
                            path: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"test_account">;
                        accountId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"vendor_test">;
                        accountId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">;
                    workingBacking: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"local">;
                        catalogId: z.ZodString;
                        config: z.ZodObject<{
                            database: z.ZodOptional<z.ZodString>;
                            user: z.ZodOptional<z.ZodString>;
                            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        substituteImage: z.ZodOptional<z.ZodObject<{
                            digest: z.ZodString;
                            catalogDigest: z.ZodString;
                            approvalRef: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"project_image">;
                        imageId: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"emulated">;
                        catalogId: z.ZodString;
                        awsServices: z.ZodArray<z.ZodString>;
                        region: z.ZodString;
                        resources: z.ZodOptional<z.ZodObject<{
                            provider: z.ZodEnum<{
                                cloudformation: "cloudformation";
                                terraform: "terraform";
                                cdk: "cdk";
                            }>;
                            path: z.ZodString;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">>;
                    fallback: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"fake">;
                        fixtureSetRef: z.ZodString;
                        unmatched: z.ZodEnum<{
                            fail: "fail";
                            schema_synth: "schema_synth";
                        }>;
                        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            origin: z.ZodLiteral<"customer">;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"recorded">;
                            recordedOn: z.ZodString;
                            mockSet: z.ZodOptional<z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_setup">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            origin: z.ZodLiteral<"rovara_task">;
                            mockSet: z.ZodObject<{
                                setId: z.ZodString;
                                version: z.ZodNumber;
                                store: z.ZodEnum<{
                                    rovara: "rovara";
                                    repo: "repo";
                                }>;
                                path: z.ZodOptional<z.ZodString>;
                            }, z.core.$strict>;
                        }, z.core.$strict>], "origin">>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"none">;
                        reason: z.ZodEnum<{
                            faked_by_tests: "faked_by_tests";
                            declined: "declined";
                            not_supported: "not_supported";
                        }>;
                        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "kind">>;
                    config: z.ZodOptional<z.ZodObject<{
                        endpointName: z.ZodOptional<z.ZodString>;
                        model: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            mode: z.ZodLiteral<"canned">;
                            origin: z.ZodEnum<{
                                recorded: "recorded";
                                hand_written: "hand_written";
                            }>;
                            fixtureSetRef: z.ZodString;
                            recordedOn: z.ZodOptional<z.ZodString>;
                            unmatched: z.ZodEnum<{
                                fail: "fail";
                                made_up: "made_up";
                            }>;
                        }, z.core.$strict>, z.ZodObject<{
                            mode: z.ZodLiteral<"stand_in">;
                            schema: z.ZodObject<{
                                response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                                request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                            }, z.core.$strict>;
                            memoryMiB: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            mode: z.ZodLiteral<"image">;
                            imageId: z.ZodString;
                            architecture: z.ZodEnum<{
                                arm64: "arm64";
                                x86_64: "x86_64";
                            }>;
                            memoryMiB: z.ZodNumber;
                            modelArchiveDigest: z.ZodOptional<z.ZodString>;
                        }, z.core.$strict>], "mode">>;
                    }, z.core.$strict>>;
                    connect: z.ZodObject<{
                        env: z.ZodArray<z.ZodObject<{
                            name: z.ZodString;
                            template: z.ZodString;
                        }, z.core.$strict>>;
                        hostAliases: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>;
                    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                        lock: z.ZodOptional<z.ZodObject<{
                            version: z.ZodLiteral<1>;
                            hash: z.ZodString;
                            from: z.ZodArray<z.ZodString>;
                        }, z.core.$strict>>;
                    }, z.core.$strict>, z.ZodObject<{
                        fixturePath: z.ZodString;
                    }, z.core.$strict>]>>;
                    reset: z.ZodEnum<{
                        fresh_per_round: "fresh_per_round";
                        between_checks: "between_checks";
                    }>;
                }, z.core.$strict>>>;
                data: z.ZodObject<{
                    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        command: z.ZodObject<{
                            cwd: z.ZodString;
                            executable: z.ZodString;
                            args: z.ZodArray<z.ZodString>;
                            timeoutSeconds: z.ZodNumber;
                            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        }, z.core.$strict>;
                    }, z.core.$strict>, z.ZodObject<{
                        fixturePath: z.ZodString;
                    }, z.core.$strict>]>>;
                    generator: z.ZodLiteral<"faker_seeded">;
                    seed: z.ZodNumber;
                }, z.core.$strict>;
                accounts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"seed_command">;
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"cognito_test_pool">;
                    userPoolId: z.ZodString;
                    region: z.ZodString;
                    roleArn: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"http_hook">;
                    createUrl: z.ZodString;
                    deleteUrl: z.ZodString;
                    tokenSecretName: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    profileId: z.ZodString;
                    provisioner: z.ZodLiteral<"registered">;
                    registryProfileId: z.ZodString;
                }, z.core.$strict>], "provisioner">>;
                prodDeny: z.ZodObject<{
                    accountIds: z.ZodArray<z.ZodString>;
                    hosts: z.ZodArray<z.ZodString>;
                    arnPrefixes: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                preview: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodEnum<{
                        cloudformation: "cloudformation";
                        terraform: "terraform";
                        cdk: "cdk";
                        script: "script";
                    }>;
                    stackTemplate: z.ZodString;
                    deployRoleArn: z.ZodString;
                    ttlHours: z.ZodNumber;
                    costCapUsdPerDay: z.ZodNumber;
                    fallbackTier: z.ZodEnum<{
                        ask: "ask";
                        sandbox: "sandbox";
                    }>;
                }, z.core.$strict>>;
                shared: z.ZodOptional<z.ZodObject<{
                    baseUrl: z.ZodString;
                    leaseScope: z.ZodEnum<{
                        env: "env";
                        account: "account";
                    }>;
                    dataNamespace: z.ZodLiteral<"task_prefix">;
                }, z.core.$strict>>;
                capture: z.ZodObject<{
                    screenshots: z.ZodEnum<{
                        failed: "failed";
                        all: "all";
                    }>;
                    video: z.ZodBoolean;
                    traces: z.ZodBoolean;
                }, z.core.$strict>;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        generalFakes: z.ZodOptional<z.ZodObject<{
            services: z.ZodArray<z.ZodObject<{
                variable: z.ZodString;
                spec: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        setupMetaRepo: z.ZodOptional<z.ZodString>;
        workflowPhase: z.ZodOptional<z.ZodEnum<{
            REQUIREMENTS: "REQUIREMENTS";
            DESIGN: "DESIGN";
            IMPLEMENTATION_PLAN: "IMPLEMENTATION_PLAN";
        }>>;
        planFormat: z.ZodOptional<z.ZodLiteral<"structured">>;
        workflowE2EPlanVersion: z.ZodOptional<z.ZodLiteral<2>>;
        workflowFeedbackReview: z.ZodOptional<z.ZodObject<{
            taskId: z.ZodString;
            workflowRevision: z.ZodNumber;
            candidateDigest: z.ZodString;
        }, z.core.$strict>>;
        workflowFeedbackApproval: z.ZodOptional<z.ZodObject<{
            taskId: z.ZodString;
            requestId: z.ZodString;
            ownerId: z.ZodString;
            decisionWorkflowRevision: z.ZodNumber;
            activeWorkflowRevision: z.ZodNumber;
            reviewDigest: z.ZodString;
            proposalDigest: z.ZodString;
            bundleDigests: z.ZodArray<z.ZodString>;
            candidateDigest: z.ZodString;
            selectedFindingIds: z.ZodArray<z.ZodString>;
            selectedCommentIds: z.ZodArray<z.ZodString>;
            autonomy: z.ZodOptional<z.ZodObject<{
                level: z.ZodEnum<{
                    prepare: "prepare";
                    run: "run";
                }>;
                recipeDigest: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            ciFailuresDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        workflowE2EAdmission: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            kind: z.ZodOptional<z.ZodLiteral<"application">>;
            agentSteps: z.ZodOptional<z.ZodLiteral<true>>;
            captureExtras: z.ZodOptional<z.ZodLiteral<true>>;
            taskId: z.ZodString;
            workflowRevision: z.ZodNumber;
            candidateDigest: z.ZodString;
            roundId: z.ZodString;
            groupRunIds: z.ZodArray<z.ZodString>;
            admissionRef: z.ZodObject<{
                key: z.ZodString;
                sha256: z.ZodString;
                byteLength: z.ZodNumber;
            }, z.core.$strict>;
            purpose: z.ZodOptional<z.ZodEnum<{
                baseline: "baseline";
                replay: "replay";
                grounding: "grounding";
            }>>;
            baseCommitSha: z.ZodOptional<z.ZodString>;
            attempt: z.ZodOptional<z.ZodNumber>;
            sourceRoundId: z.ZodOptional<z.ZodString>;
            planArtifactSha256: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        workflowE2EBaselineSource: z.ZodOptional<z.ZodLiteral<true>>;
        workflowE2EGroundingSource: z.ZodOptional<z.ZodLiteral<true>>;
        workflowDependencies: z.ZodOptional<z.ZodObject<{
            approval: z.ZodObject<{
                artifactDigest: z.ZodString;
                graphDigest: z.ZodString;
                workflowRevision: z.ZodNumber;
                actorId: z.ZodString;
                runId: z.ZodString;
            }, z.core.$strict>;
            graph: z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                taskId: z.ZodString;
                version: z.ZodNumber;
                items: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    title: z.ZodString;
                    description: z.ZodString;
                    repository: z.ZodString;
                    dependsOn: z.ZodArray<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
            parallel: z.ZodOptional<z.ZodObject<{
                max: z.ZodNumber;
            }, z.core.$strict>>;
            resumeTreeSha: z.ZodOptional<z.ZodString>;
            sequenceStart: z.ZodOptional<z.ZodNumber>;
            peopleRevision: z.ZodOptional<z.ZodNumber>;
            resumeProgress: z.ZodOptional<z.ZodArray<z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                graphDigest: z.ZodString;
                runId: z.ZodString;
                itemId: z.ZodString;
                sequence: z.ZodNumber;
                state: z.ZodEnum<{
                    FAILED: "FAILED";
                    UNKNOWN: "UNKNOWN";
                    STARTED: "STARTED";
                    IMPLEMENTED: "IMPLEMENTED";
                }>;
                operationId: z.ZodString;
                baseTreeSha: z.ZodString;
                candidateTreeSha: z.ZodOptional<z.ZodString>;
                integratedTreeSha: z.ZodOptional<z.ZodString>;
                at: z.ZodString;
                producer: z.ZodString;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        workflowBase: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            baseCommitSha: z.ZodString;
        }, z.core.$strict>>>;
        workflowReviewChecks: z.ZodOptional<z.ZodObject<{
            reviewOnly: z.ZodBoolean;
            checks: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                command: z.ZodString;
            }, z.core.$strict>>;
            noneReason: z.ZodOptional<z.ZodString>;
            rerun: z.ZodOptional<z.ZodArray<z.ZodObject<{
                command: z.ZodString;
                status: z.ZodEnum<{
                    FAILED: "FAILED";
                    UNKNOWN: "UNKNOWN";
                    PASS: "PASS";
                }>;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        workflowReviewPlan: z.ZodOptional<z.ZodObject<{
            markdown: z.ZodString;
            sha256: z.ZodString;
            e2eIntent: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                requestedTargetIds: z.ZodArray<z.ZodString>;
                portableOperationRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    operationId: z.ZodString;
                    applicationId: z.ZodString;
                    requestedTargetIds: z.ZodArray<z.ZodString>;
                    packageExportSubpath: z.ZodString;
                    moduleSpecifier: z.ZodString;
                    callableSelector: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"default">;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"named">;
                        exportName: z.ZodString;
                    }, z.core.$strict>], "kind">;
                }, z.core.$strict>>>;
                mockFixtureRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    componentId: z.ZodString;
                    requestedTargetId: z.ZodString;
                    operationId: z.ZodString;
                    sourcePath: z.ZodString;
                    sourceSha256: z.ZodString;
                }, z.core.$strict>>>;
                accountContextRefs: z.ZodArray<z.ZodObject<{
                    applicationId: z.ZodString;
                    profileId: z.ZodString;
                    sourcePath: z.ZodString;
                    sourceSha256: z.ZodString;
                }, z.core.$strict>>;
                scenarios: z.ZodArray<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
                    scenarioId: string;
                    requirementId: string;
                    requestedTargetIds: string[];
                    required: boolean;
                    accountProfileId: string;
                    minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
                    requiredRealComponentIds: string[];
                    steps: ({
                        kind: "choose-file";
                        fixtureFileId: string;
                    } | {
                        kind: "set-permission";
                        permission: string;
                        value: "deny" | "reset" | "grant";
                    } | {
                        kind: "restart-app";
                    } | {
                        kind: "deep-link";
                        path: string;
                    } | {
                        kind: "swipe";
                        direction: "up" | "down" | "left" | "right";
                    } | {
                        kind: "tap";
                        testId: string;
                    } | {
                        kind: "launch-app";
                    } | {
                        kind: "inspect-contract";
                        operationId: string;
                    } | {
                        kind: "invoke-contract";
                        operationId: string;
                        input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                    } | {
                        kind: "request";
                        requestId: string;
                        path: string;
                        method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                        body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                    } | {
                        kind: "agent";
                        goal: string;
                        maxActions: number;
                    } | {
                        kind: "click";
                        testId: string;
                    } | {
                        kind: "fill";
                        testId: string;
                        value: string;
                    } | {
                        kind: "navigate";
                        path: string;
                    })[];
                    assertions: ({
                        kind: "text";
                        testId: string;
                        equals: string;
                    } | {
                        kind: "visible";
                        testId: string;
                        equals: boolean;
                    } | {
                        kind: "csv";
                        downloadName: string;
                        columns: string[];
                        rows: string[][];
                    } | {
                        kind: "http-status";
                        path: string;
                        method: "GET" | "POST";
                        equals: number;
                    } | {
                        kind: "json";
                        responseId: string;
                        schemaRef: string;
                        equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                    } | {
                        kind: "state";
                        probeId: string;
                        equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                        pollTimeoutMs: number;
                    } | {
                        kind: "file";
                        fixtureRootId: string;
                        relativePath: string;
                        sha256: string;
                    })[];
                    sessionPath?: "a" | "b" | "c" | undefined;
                    role?: string | undefined;
                }, unknown>>>;
                semanticExportDeltas: z.ZodArray<z.ZodObject<{
                    applicationId: z.ZodString;
                    operationId: z.ZodString;
                    requestedTargetIds: z.ZodArray<z.ZodString>;
                    expectedExportNames: z.ZodArray<z.ZodString>;
                    reason: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                schemaVersion: z.ZodLiteral<2>;
                requestedTargetIds: z.ZodArray<z.ZodString>;
                portableOperationRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    operationId: z.ZodString;
                    applicationId: z.ZodString;
                    requestedTargetIds: z.ZodArray<z.ZodString>;
                    packageExportSubpath: z.ZodString;
                    moduleSpecifier: z.ZodString;
                    callableSelector: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"default">;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"named">;
                        exportName: z.ZodString;
                    }, z.core.$strict>], "kind">;
                }, z.core.$strict>>>;
                mockFixtureRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    componentId: z.ZodString;
                    requestedTargetId: z.ZodString;
                    operationId: z.ZodString;
                    sourcePath: z.ZodString;
                    sourceSha256: z.ZodString;
                }, z.core.$strict>>>;
                accountContextRefs: z.ZodArray<z.ZodObject<{
                    applicationId: z.ZodString;
                    profileId: z.ZodString;
                    sourcePath: z.ZodString;
                    sourceSha256: z.ZodString;
                }, z.core.$strict>>;
                scenarios: z.ZodArray<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
                    scenarioId: string;
                    requirementId: string;
                    requestedTargetIds: string[];
                    required: boolean;
                    accountProfileId: string;
                    minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
                    requiredRealComponentIds: string[];
                    steps: ({
                        kind: "choose-file";
                        fixtureFileId: string;
                    } | {
                        kind: "set-permission";
                        permission: string;
                        value: "deny" | "reset" | "grant";
                    } | {
                        kind: "restart-app";
                    } | {
                        kind: "deep-link";
                        path: string;
                    } | {
                        kind: "swipe";
                        direction: "up" | "down" | "left" | "right";
                    } | {
                        kind: "tap";
                        testId: string;
                    } | {
                        kind: "launch-app";
                    } | {
                        kind: "inspect-contract";
                        operationId: string;
                    } | {
                        kind: "invoke-contract";
                        operationId: string;
                        input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                    } | {
                        kind: "request";
                        requestId: string;
                        path: string;
                        method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                        body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                    } | {
                        kind: "agent";
                        goal: string;
                        maxActions: number;
                    } | {
                        kind: "click";
                        testId: string;
                    } | {
                        kind: "fill";
                        testId: string;
                        value: string;
                    } | {
                        kind: "navigate";
                        path: string;
                    })[];
                    assertions: ({
                        kind: "text";
                        testId: string;
                        equals: string;
                    } | {
                        kind: "visible";
                        testId: string;
                        equals: boolean;
                    } | {
                        kind: "csv";
                        downloadName: string;
                        columns: string[];
                        rows: string[][];
                    } | {
                        kind: "http-status";
                        path: string;
                        method: "GET" | "POST";
                        equals: number;
                    } | {
                        kind: "json";
                        responseId: string;
                        schemaRef: string;
                        equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                    } | {
                        kind: "state";
                        probeId: string;
                        equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                            [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null)[] | {
                            [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                        } | null;
                        pollTimeoutMs: number;
                    } | {
                        kind: "file";
                        fixtureRootId: string;
                        relativePath: string;
                        sha256: string;
                    })[];
                    sessionPath?: "a" | "b" | "c" | undefined;
                    role?: string | undefined;
                }, unknown>>>;
                semanticExportDeltas: z.ZodArray<z.ZodObject<{
                    applicationId: z.ZodString;
                    operationId: z.ZodString;
                    requestedTargetIds: z.ZodArray<z.ZodString>;
                    expectedExportNames: z.ZodArray<z.ZodString>;
                    reason: z.ZodString;
                }, z.core.$strict>>;
                applicationRuntimeRefs: z.ZodArray<z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    recipeDigest: z.ZodString;
                    sourceRefs: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        sha256: z.ZodString;
                    }, z.core.$strict>>;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                }, z.core.$strict>>;
                unavailableTargetRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    accountProfileId: z.ZodString;
                    sourceRefs: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        sha256: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>>>;
                runtimeAccountRefs: z.ZodArray<z.ZodObject<{
                    applicationId: z.ZodString;
                    profileId: z.ZodString;
                    revision: z.ZodNumber;
                    definitionDigest: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>], "schemaVersion">>;
        }, z.core.$strict>>;
        workflowApprovedPlan: z.ZodOptional<z.ZodObject<{
            markdown: z.ZodString;
            sha256: z.ZodString;
            ownerInstructions: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        workflowReviewFeedback: z.ZodOptional<z.ZodArray<z.ZodObject<{
            summary: z.ZodString;
            fileChanges: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                path: z.ZodString;
                change: z.ZodString;
            }, z.core.$strict>>;
            ownerNote: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        workflowReviewSpec: z.ZodOptional<z.ZodObject<{
            specPath: z.ZodString;
            specCommit: z.ZodString;
            requirements: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                path: z.ZodString;
                kind: z.ZodLiteral<"requirement">;
            }, z.core.$strict>>;
            truncated: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strict>>;
        workflowReviewContext: z.ZodOptional<z.ZodObject<{
            request: z.ZodOptional<z.ZodString>;
            checkOutput: z.ZodOptional<z.ZodString>;
            earlier: z.ZodOptional<z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    CRITIC: "CRITIC";
                    SECURITY: "SECURITY";
                }>;
                text: z.ZodString;
                file: z.ZodOptional<z.ZodString>;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>>;
            securityTier: z.ZodOptional<z.ZodObject<{
                level: z.ZodEnum<{
                    light: "light";
                    normal: "normal";
                    full: "full";
                }>;
                reason: z.ZodString;
            }, z.core.$strict>>;
            browserEvidence: z.ZodOptional<z.ZodObject<{
                notRun: z.ZodOptional<z.ZodString>;
                pages: z.ZodArray<z.ZodObject<{
                    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                    status: z.ZodEnum<{
                        not_run: "not_run";
                        shown: "shown";
                    }>;
                    note: z.ZodOptional<z.ZodString>;
                    consoleErrors: z.ZodOptional<z.ZodObject<{
                        before: z.ZodNumber;
                        after: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                images: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                    side: z.ZodEnum<{
                        before: "before";
                        after: "after";
                    }>;
                    jpegBase64: z.ZodString;
                }, z.core.$strict>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        workflowReviewNote: z.ZodOptional<z.ZodString>;
        workflowReviewers: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>>>;
        workflowReviewRisk: z.ZodOptional<z.ZodLiteral<true>>;
        workflowSecondReviewer: z.ZodOptional<z.ZodObject<{
            candidates: z.ZodArray<z.ZodObject<{
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                }, z.core.$strict>;
                modelRoute: z.ZodOptional<z.ZodObject<{
                    identity: z.ZodOptional<z.ZodObject<{
                        provider: z.ZodLiteral<"openrouter">;
                        sourceId: z.ZodString;
                        connectionRevision: z.ZodString;
                        modelId: z.ZodString;
                    }, z.core.$strict>>;
                    alias: z.ZodString;
                    api: z.ZodEnum<{
                        "anthropic-messages": "anthropic-messages";
                        "openai-responses": "openai-responses";
                        "openai-completions": "openai-completions";
                    }>;
                    catalog: z.ZodString;
                    limits: z.ZodOptional<z.ZodObject<{
                        contextWindow: z.ZodNumber;
                        maxOutputTokens: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                keySlot: z.ZodOptional<z.ZodLiteral<"second_review">>;
            }, z.core.$strict>>;
            context: z.ZodOptional<z.ZodEnum<{
                change_only: "change_only";
                same_as_first: "same_as_first";
            }>>;
        }, z.core.$strict>>;
        designReview: z.ZodOptional<z.ZodObject<{
            version: z.ZodLiteral<1>;
            round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            reviewers: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                keySlot: z.ZodString;
                packetDigest: z.ZodString;
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                }, z.core.$strict>;
                modelRoute: z.ZodOptional<z.ZodObject<{
                    identity: z.ZodOptional<z.ZodObject<{
                        provider: z.ZodLiteral<"openrouter">;
                        sourceId: z.ZodString;
                        connectionRevision: z.ZodString;
                        modelId: z.ZodString;
                    }, z.core.$strict>>;
                    alias: z.ZodString;
                    api: z.ZodEnum<{
                        "anthropic-messages": "anthropic-messages";
                        "openai-responses": "openai-responses";
                        "openai-completions": "openai-completions";
                    }>;
                    catalog: z.ZodString;
                    limits: z.ZodOptional<z.ZodObject<{
                        contextWindow: z.ZodNumber;
                        maxOutputTokens: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            baseCommits: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            merge: z.ZodOptional<z.ZodObject<{
                keySlot: z.ZodString;
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                }, z.core.$strict>;
                modelRoute: z.ZodOptional<z.ZodObject<{
                    identity: z.ZodOptional<z.ZodObject<{
                        provider: z.ZodLiteral<"openrouter">;
                        sourceId: z.ZodString;
                        connectionRevision: z.ZodString;
                        modelId: z.ZodString;
                    }, z.core.$strict>>;
                    alias: z.ZodString;
                    api: z.ZodEnum<{
                        "anthropic-messages": "anthropic-messages";
                        "openai-responses": "openai-responses";
                        "openai-completions": "openai-completions";
                    }>;
                    catalog: z.ZodString;
                    limits: z.ZodOptional<z.ZodObject<{
                        contextWindow: z.ZodNumber;
                        maxOutputTokens: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                prompt: z.ZodObject<{
                    id: z.ZodString;
                    version: z.ZodNumber;
                    text: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        workflowFix: z.ZodOptional<z.ZodObject<{
            source: z.ZodEnum<{
                conflict: "conflict";
                tests: "tests";
                ci: "ci";
                feedback: "feedback";
            }>;
            startFrom: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        specWrite: z.ZodOptional<z.ZodObject<{
            format: z.ZodString;
            kind: z.ZodEnum<{
                feature: "feature";
                bugfix: "bugfix";
            }>;
            planDigest: z.ZodString;
        }, z.core.$strict>>;
        contextSources: z.ZodOptional<z.ZodLiteral<true>>;
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>;
        chatgpt: z.ZodOptional<z.ZodObject<{
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        modelSelectionDiagnostic: z.ZodOptional<z.ZodString>;
        readiness: z.ZodOptional<z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>>;
        detectedChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>>;
        agentStep: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>;
            tools: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                find: "find";
                edit: "edit";
                read: "read";
                write: "write";
                bash: "bash";
                grep: "grep";
                ls: "ls";
            }>>>;
            skills: z.ZodOptional<z.ZodArray<z.ZodObject<{
                skillId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>>>;
            timeoutMs: z.ZodOptional<z.ZodNumber>;
            promptSection: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodString>>;
            agentId: z.ZodUnion<readonly [z.ZodEnum<{
                "rovara-code": "rovara-code";
                "ticket-triage": "ticket-triage";
                "root-cause-analyst": "root-cause-analyst";
                "code-reviewer": "code-reviewer";
                "deploy-reviewer": "deploy-reviewer";
                "service-reviewer": "service-reviewer";
            }>, z.ZodString]>;
            stepId: z.ZodString;
            kind: z.ZodLiteral<"coding">;
        }, z.core.$strict>, z.ZodObject<{
            version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>;
            instructions: z.ZodString;
            workspace: z.ZodEnum<{
                none: "none";
                read: "read";
            }>;
            inputs: z.ZodPipe<z.ZodString, z.ZodString>;
            timeoutMs: z.ZodOptional<z.ZodNumber>;
            skills: z.ZodOptional<z.ZodArray<z.ZodObject<{
                skillId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>>>;
            resultContract: z.ZodOptional<z.ZodObject<{
                branches: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    description: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            checkout: z.ZodOptional<z.ZodArray<z.ZodObject<{
                repository: z.ZodString;
                pullRequest: z.ZodNumber;
                headSha: z.ZodString;
            }, z.core.$strict>>>;
            agentId: z.ZodUnion<readonly [z.ZodEnum<{
                "rovara-code": "rovara-code";
                "ticket-triage": "ticket-triage";
                "root-cause-analyst": "root-cause-analyst";
                "code-reviewer": "code-reviewer";
                "deploy-reviewer": "deploy-reviewer";
                "service-reviewer": "service-reviewer";
            }>, z.ZodString]>;
            stepId: z.ZodString;
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>], "kind">>;
        standingInstructions: z.ZodOptional<z.ZodObject<{
            text: z.ZodString;
            digest: z.ZodString;
            company: z.ZodOptional<z.ZodObject<{
                version: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        modelRoute: z.ZodOptional<z.ZodObject<{
            identity: z.ZodOptional<z.ZodObject<{
                provider: z.ZodLiteral<"openrouter">;
                sourceId: z.ZodString;
                connectionRevision: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            alias: z.ZodString;
            api: z.ZodEnum<{
                "anthropic-messages": "anthropic-messages";
                "openai-responses": "openai-responses";
                "openai-completions": "openai-completions";
            }>;
            catalog: z.ZodString;
            limits: z.ZodOptional<z.ZodObject<{
                contextWindow: z.ZodNumber;
                maxOutputTokens: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        modelPolicy: z.ZodOptional<z.ZodObject<{
            version: z.ZodLiteral<1>;
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            companyRevision: z.ZodNumber;
            recipeDigest: z.ZodString;
        }, z.core.$strict>>;
        learnedContext: z.ZodOptional<z.ZodObject<{
            v: z.ZodLiteral<1>;
            setVersion: z.ZodNumber;
            stage: z.ZodEnum<{
                IMPLEMENT: "IMPLEMENT";
                UNDERSTAND: "UNDERSTAND";
                PLAN: "PLAN";
                PLAN_CRITIQUE: "PLAN_CRITIQUE";
                REVIEW: "REVIEW";
            }>;
            lessons: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                version: z.ZodNumber;
                type: z.ZodEnum<{
                    convention: "convention";
                    fact: "fact";
                    pitfall: "pitfall";
                    procedure: "procedure";
                    preference: "preference";
                    review_check: "review_check";
                }>;
                title: z.ZodString;
                description: z.ZodString;
                body: z.ZodString;
                scopeLabel: z.ZodString;
                citations: z.ZodArray<z.ZodObject<{
                    kind: z.ZodLiteral<"code">;
                    repo: z.ZodString;
                    path: z.ZodString;
                    startLine: z.ZodNumber;
                    endLine: z.ZodNumber;
                    anchor: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            priorLoaded: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                type: z.ZodEnum<{
                    convention: "convention";
                    fact: "fact";
                    pitfall: "pitfall";
                    procedure: "procedure";
                    preference: "preference";
                    review_check: "review_check";
                }>;
                title: z.ZodString;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        learnedRefs: z.ZodOptional<z.ZodObject<{
            v: z.ZodLiteral<1>;
            orgId: z.ZodString;
            project: z.ZodString;
            setVersion: z.ZodNumber;
            stage: z.ZodEnum<{
                IMPLEMENT: "IMPLEMENT";
                UNDERSTAND: "UNDERSTAND";
                PLAN: "PLAN";
                PLAN_CRITIQUE: "PLAN_CRITIQUE";
                REVIEW: "REVIEW";
            }>;
            audience: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"shared">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"private">;
                developerId: z.ZodString;
            }, z.core.$strict>], "kind">;
            taskId: z.ZodOptional<z.ZodString>;
            file: z.ZodOptional<z.ZodObject<{
                repository: z.ZodString;
            }, z.core.$strict>>;
            snapshotId: z.ZodOptional<z.ZodString>;
            lessons: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                version: z.ZodNumber;
            }, z.core.$strict>>;
            priorLoaded: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        wikiContext: z.ZodOptional<z.ZodObject<{
            v: z.ZodLiteral<1>;
            project: z.ZodString;
            pages: z.ZodArray<z.ZodObject<{
                pageId: z.ZodString;
                kind: z.ZodEnum<{
                    architecture: "architecture";
                    repo: "repo";
                    connections: "connections";
                    topic: "topic";
                    overview: "overview";
                    module: "module";
                }>;
                title: z.ZodString;
                summary: z.ZodString;
                parentId: z.ZodOptional<z.ZodString>;
                order: z.ZodNumber;
                repos: z.ZodArray<z.ZodObject<{
                    repo: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>>;
                blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"heading">;
                    blockId: z.ZodString;
                    level: z.ZodUnion<readonly [z.ZodLiteral<2>, z.ZodLiteral<3>]>;
                    text: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"paragraph">;
                    blockId: z.ZodString;
                    text: z.ZodString;
                    claimIds: z.ZodArray<z.ZodString>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"diagram">;
                    blockId: z.ZodString;
                    mermaid: z.ZodString;
                    claimIds: z.ZodArray<z.ZodString>;
                }, z.core.$strict>], "kind">>;
                claims: z.ZodArray<z.ZodObject<{
                    claimId: z.ZodString;
                    source: z.ZodEnum<{
                        changed: "changed";
                        found: "found";
                    }>;
                    citations: z.ZodArray<z.ZodObject<{
                        repo: z.ZodString;
                        path: z.ZodString;
                        commit: z.ZodString;
                        line: z.ZodNumber;
                        lineEnd: z.ZodOptional<z.ZodNumber>;
                        quote: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                notes: z.ZodArray<z.ZodObject<{
                    noteId: z.ZodString;
                    text: z.ZodString;
                }, z.core.$strict>>;
                staleBlockIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            leftOut: z.ZodNumber;
        }, z.core.$strict>>;
        knowledgeContext: z.ZodOptional<z.ZodObject<{
            v: z.ZodLiteral<1>;
            stage: z.ZodEnum<{
                IMPLEMENT: "IMPLEMENT";
                UNDERSTAND: "UNDERSTAND";
                PLAN: "PLAN";
                PLAN_CRITIQUE: "PLAN_CRITIQUE";
                REVIEW: "REVIEW";
            }>;
            facts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                statement: z.ZodString;
                evidence: z.ZodOptional<z.ZodObject<{
                    count: z.ZodNumber;
                    windowDays: z.ZodNumber;
                }, z.core.$strict>>;
                paths: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>>;
            skills: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                description: z.ZodString;
            }, z.core.$strict>>>;
            more: z.ZodOptional<z.ZodObject<{
                areas: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    units: z.ZodNumber;
                }, z.core.$strict>>;
                leftOut: z.ZodNumber;
            }, z.core.$strict>>;
            pushedScopes: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                repos: z.ZodArray<z.ZodString>;
                paths: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>>;
            pull: z.ZodOptional<z.ZodObject<{
                units: z.ZodArray<z.ZodObject<{
                    kind: z.ZodEnum<{
                        rule: "rule";
                        skill: "skill";
                        fact: "fact";
                        lesson: "lesson";
                    }>;
                    id: z.ZodString;
                    version: z.ZodOptional<z.ZodNumber>;
                    subtype: z.ZodOptional<z.ZodEnum<{
                        convention: "convention";
                        fact: "fact";
                        pitfall: "pitfall";
                        procedure: "procedure";
                        preference: "preference";
                        review_check: "review_check";
                    }>>;
                    statement: z.ZodString;
                    why: z.ZodString;
                    detail: z.ZodOptional<z.ZodString>;
                    scopeLabel: z.ZodString;
                    repos: z.ZodArray<z.ZodString>;
                    paths: z.ZodArray<z.ZodString>;
                    trust: z.ZodEnum<{
                        measured: "measured";
                        team_rule: "team_rule";
                        team_approved: "team_approved";
                    }>;
                    proven: z.ZodOptional<z.ZodLiteral<true>>;
                    evidence: z.ZodOptional<z.ZodObject<{
                        count: z.ZodNumber;
                        windowDays: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                leftOut: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        rovaraSkills: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            description: z.ZodString;
            version: z.ZodNumber;
            digest: z.ZodString;
            content: z.ZodString;
        }, z.core.$strict>>>;
        evalFiles: z.ZodOptional<z.ZodObject<{
            repository: z.ZodString;
            lessonsFile: z.ZodObject<{
                path: z.ZodLiteral<".rovara/lessons.md">;
                content: z.ZodString;
            }, z.core.$strict>;
            pointerLine: z.ZodString;
        }, z.core.$strict>>;
        ownerRedirect: z.ZodOptional<z.ZodObject<{
            messageId: z.ZodString;
            sender: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
        diagnosis: z.ZodOptional<z.ZodObject<{
            diagnosisId: z.ZodString;
        }, z.core.$strict>>;
        evidenceCapture: z.ZodOptional<z.ZodLiteral<true>>;
        usageCheckpoints: z.ZodOptional<z.ZodLiteral<true>>;
        checkReportNewTests: z.ZodOptional<z.ZodLiteral<true>>;
        egressPolicy: z.ZodOptional<z.ZodObject<{
            phase: z.ZodEnum<{
                open: "open";
                restricted: "restricted";
            }>;
            hosts: z.ZodArray<z.ZodString>;
            blocked: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        browserEvidence: z.ZodOptional<z.ZodObject<{
            repository: z.ZodOptional<z.ZodString>;
            mask: z.ZodOptional<z.ZodArray<z.ZodString>>;
            signIn: z.ZodOptional<z.ZodObject<{
                path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                usernameSelector: z.ZodString;
                passwordSelector: z.ZodString;
                submitSelector: z.ZodString;
                successPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
                successSelector: z.ZodOptional<z.ZodString>;
                credentialRef: z.ZodString;
            }, z.core.$strict>>;
            video: z.ZodOptional<z.ZodObject<{
                fixtureDataOnly: z.ZodLiteral<true>;
            }, z.core.$strict>>;
            startCommand: z.ZodString;
            port: z.ZodNumber;
            readyPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
            framework: z.ZodOptional<z.ZodEnum<{
                nextjs: "nextjs";
            }>>;
            routes: z.ZodArray<z.ZodObject<{
                path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                files: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        browserEvidencePageChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            proves: z.ZodArray<z.ZodString>;
            route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
            expect: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    text: "text";
                    visible: "visible";
                    hidden: "hidden";
                }>;
                by: z.ZodUnion<readonly [z.ZodObject<{
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    text: z.ZodString;
                }, z.core.$strict>]>;
                equals: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        browserEvidencePageMeasures: z.ZodOptional<z.ZodArray<z.ZodObject<{
            proves: z.ZodArray<z.ZodString>;
            route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
            viewport: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                preset: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                width: z.ZodNumber;
            }, z.core.$strict>]>>;
            steps: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                do: z.ZodLiteral<"click">;
                target: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"hover">;
                target: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"focus">;
                target: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"fill">;
                target: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
                value: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                do: z.ZodLiteral<"press">;
                key: z.ZodEnum<{
                    Enter: "Enter";
                    Tab: "Tab";
                    Escape: "Escape";
                    ArrowUp: "ArrowUp";
                    ArrowDown: "ArrowDown";
                    ArrowLeft: "ArrowLeft";
                    ArrowRight: "ArrowRight";
                    Home: "Home";
                    End: "End";
                    PageUp: "PageUp";
                    PageDown: "PageDown";
                    Space: "Space";
                    "Shift+Tab": "Shift+Tab";
                }>;
                times: z.ZodOptional<z.ZodNumber>;
                target: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>>;
            }, z.core.$strict>], "do">>>;
            expect: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"visible">;
                by: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"hidden">;
                by: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"text">;
                by: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
                equals: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"style">;
                by: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
                property: z.ZodEnum<{
                    cursor: "cursor";
                    display: "display";
                    color: "color";
                    "background-color": "background-color";
                    "border-top-color": "border-top-color";
                    "border-right-color": "border-right-color";
                    "border-bottom-color": "border-bottom-color";
                    "border-left-color": "border-left-color";
                    "outline-color": "outline-color";
                    "font-size": "font-size";
                    "font-weight": "font-weight";
                    opacity: "opacity";
                    "border-top-width": "border-top-width";
                    "border-top-left-radius": "border-top-left-radius";
                    "text-transform": "text-transform";
                    "text-decoration-line": "text-decoration-line";
                    "font-style": "font-style";
                    visibility: "visibility";
                }>;
                test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    op: z.ZodLiteral<"colourIs">;
                    colour: z.ZodUnion<readonly [z.ZodObject<{
                        hex: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        family: z.ZodString;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"colourDiffersFrom">;
                    from: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"equalsKeyword">;
                    keyword: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"atLeast">;
                    value: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"atMost">;
                    value: z.ZodNumber;
                }, z.core.$strict>], "op">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"layout">;
                by: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
                test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    op: z.ZodEnum<{
                        inside: "inside";
                        rightOf: "rightOf";
                        leftOf: "leftOf";
                        above: "above";
                        below: "below";
                        noOverlap: "noOverlap";
                    }>;
                    of: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"alignedWith">;
                    of: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    edge: z.ZodEnum<{
                        left: "left";
                        right: "right";
                        top: "top";
                        bottom: "bottom";
                        centreX: "centreX";
                        centreY: "centreY";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"inViewportHalf">;
                    half: z.ZodEnum<{
                        left: "left";
                        right: "right";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodEnum<{
                        widthAtMost: "widthAtMost";
                        widthAtLeast: "widthAtLeast";
                        heightAtMost: "heightAtMost";
                        heightAtLeast: "heightAtLeast";
                    }>;
                    px: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"notCovered">;
                }, z.core.$strict>], "op">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"fits">;
                inside: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>>>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"state">;
                test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    op: z.ZodEnum<{
                        disabled: "disabled";
                        selected: "selected";
                        checked: "checked";
                        expanded: "expanded";
                        pressed: "pressed";
                        focused: "focused";
                        focusWithin: "focusWithin";
                    }>;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    value: z.ZodBoolean;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"urlIs">;
                    path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                }, z.core.$strict>], "op">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"accessible">;
                test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    op: z.ZodLiteral<"hasName">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    name: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"hasRole">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"contrastAtLeast">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    ratio: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"targetAtLeast">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    px: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    op: z.ZodLiteral<"axeRulePasses">;
                    rule: z.ZodEnum<{
                        label: "label";
                        list: "list";
                        listitem: "listitem";
                        "button-name": "button-name";
                        "link-name": "link-name";
                        "image-alt": "image-alt";
                        "input-image-alt": "input-image-alt";
                        "input-button-name": "input-button-name";
                        "select-name": "select-name";
                        "color-contrast": "color-contrast";
                        "aria-allowed-attr": "aria-allowed-attr";
                        "aria-required-attr": "aria-required-attr";
                        "aria-required-children": "aria-required-children";
                        "aria-required-parent": "aria-required-parent";
                        "aria-roles": "aria-roles";
                        "aria-valid-attr": "aria-valid-attr";
                        "aria-valid-attr-value": "aria-valid-attr-value";
                        "aria-hidden-focus": "aria-hidden-focus";
                        "aria-input-field-name": "aria-input-field-name";
                        "aria-toggle-field-name": "aria-toggle-field-name";
                        "frame-title": "frame-title";
                        "html-has-lang": "html-has-lang";
                        "html-lang-valid": "html-lang-valid";
                        "document-title": "document-title";
                        "nested-interactive": "nested-interactive";
                        "scrollable-region-focusable": "scrollable-region-focusable";
                        "target-size": "target-size";
                    }>;
                    within: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>>;
                }, z.core.$strict>], "op">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"focusTrap">;
                dialog: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
                opener: z.ZodUnion<readonly [z.ZodObject<{
                    role: z.ZodEnum<{
                        code: "code";
                        region: "region";
                        time: "time";
                        search: "search";
                        link: "link";
                        none: "none";
                        status: "status";
                        note: "note";
                        table: "table";
                        row: "row";
                        list: "list";
                        option: "option";
                        form: "form";
                        group: "group";
                        heading: "heading";
                        checkbox: "checkbox";
                        button: "button";
                        strong: "strong";
                        banner: "banner";
                        alert: "alert";
                        document: "document";
                        definition: "definition";
                        application: "application";
                        log: "log";
                        directory: "directory";
                        alertdialog: "alertdialog";
                        article: "article";
                        blockquote: "blockquote";
                        caption: "caption";
                        cell: "cell";
                        columnheader: "columnheader";
                        combobox: "combobox";
                        complementary: "complementary";
                        contentinfo: "contentinfo";
                        deletion: "deletion";
                        dialog: "dialog";
                        emphasis: "emphasis";
                        feed: "feed";
                        figure: "figure";
                        generic: "generic";
                        grid: "grid";
                        gridcell: "gridcell";
                        img: "img";
                        insertion: "insertion";
                        listbox: "listbox";
                        listitem: "listitem";
                        main: "main";
                        marquee: "marquee";
                        math: "math";
                        meter: "meter";
                        menu: "menu";
                        menubar: "menubar";
                        menuitem: "menuitem";
                        menuitemcheckbox: "menuitemcheckbox";
                        menuitemradio: "menuitemradio";
                        navigation: "navigation";
                        paragraph: "paragraph";
                        presentation: "presentation";
                        progressbar: "progressbar";
                        radio: "radio";
                        radiogroup: "radiogroup";
                        rowgroup: "rowgroup";
                        rowheader: "rowheader";
                        scrollbar: "scrollbar";
                        searchbox: "searchbox";
                        separator: "separator";
                        slider: "slider";
                        spinbutton: "spinbutton";
                        subscript: "subscript";
                        superscript: "superscript";
                        switch: "switch";
                        tab: "tab";
                        tablist: "tablist";
                        tabpanel: "tabpanel";
                        term: "term";
                        textbox: "textbox";
                        timer: "timer";
                        toolbar: "toolbar";
                        tooltip: "tooltip";
                        tree: "tree";
                        treegrid: "treegrid";
                        treeitem: "treeitem";
                    }>;
                    name: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>, z.ZodObject<{
                    text: z.ZodString;
                    exact: z.ZodOptional<z.ZodLiteral<true>>;
                    caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>]>;
                tabs: z.ZodNumber;
            }, z.core.$strict>], "kind">>;
            id: z.ZodString;
        }, z.core.$strict>>>;
        browserEvidenceStatePictures: z.ZodOptional<z.ZodLiteral<true>>;
        browserEvidenceSignedIn: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<"signed-in-dispatch/v1">;
            checks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                proves: z.ZodArray<z.ZodString>;
                role: z.ZodEnum<{
                    member: "member";
                    admin: "admin";
                }>;
                route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                expect: z.ZodArray<z.ZodObject<{
                    kind: z.ZodEnum<{
                        text: "text";
                        visible: "visible";
                        hidden: "hidden";
                    }>;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        text: z.ZodString;
                    }, z.core.$strict>]>;
                    equals: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            measures: z.ZodOptional<z.ZodArray<z.ZodObject<{
                proves: z.ZodArray<z.ZodString>;
                route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                viewport: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                    preset: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    width: z.ZodNumber;
                }, z.core.$strict>]>>;
                steps: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    do: z.ZodLiteral<"click">;
                    target: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    do: z.ZodLiteral<"hover">;
                    target: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    do: z.ZodLiteral<"focus">;
                    target: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    do: z.ZodLiteral<"fill">;
                    target: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    value: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    do: z.ZodLiteral<"press">;
                    key: z.ZodEnum<{
                        Enter: "Enter";
                        Tab: "Tab";
                        Escape: "Escape";
                        ArrowUp: "ArrowUp";
                        ArrowDown: "ArrowDown";
                        ArrowLeft: "ArrowLeft";
                        ArrowRight: "ArrowRight";
                        Home: "Home";
                        End: "End";
                        PageUp: "PageUp";
                        PageDown: "PageDown";
                        Space: "Space";
                        "Shift+Tab": "Shift+Tab";
                    }>;
                    times: z.ZodOptional<z.ZodNumber>;
                    target: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>>;
                }, z.core.$strict>], "do">>>;
                expect: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"visible">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"hidden">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"text">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    equals: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"style">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    property: z.ZodEnum<{
                        cursor: "cursor";
                        display: "display";
                        color: "color";
                        "background-color": "background-color";
                        "border-top-color": "border-top-color";
                        "border-right-color": "border-right-color";
                        "border-bottom-color": "border-bottom-color";
                        "border-left-color": "border-left-color";
                        "outline-color": "outline-color";
                        "font-size": "font-size";
                        "font-weight": "font-weight";
                        opacity: "opacity";
                        "border-top-width": "border-top-width";
                        "border-top-left-radius": "border-top-left-radius";
                        "text-transform": "text-transform";
                        "text-decoration-line": "text-decoration-line";
                        "font-style": "font-style";
                        visibility: "visibility";
                    }>;
                    test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        op: z.ZodLiteral<"colourIs">;
                        colour: z.ZodUnion<readonly [z.ZodObject<{
                            hex: z.ZodString;
                        }, z.core.$strict>, z.ZodObject<{
                            family: z.ZodString;
                        }, z.core.$strict>]>;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"colourDiffersFrom">;
                        from: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"equalsKeyword">;
                        keyword: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"atLeast">;
                        value: z.ZodNumber;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"atMost">;
                        value: z.ZodNumber;
                    }, z.core.$strict>], "op">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"layout">;
                    by: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        op: z.ZodEnum<{
                            inside: "inside";
                            rightOf: "rightOf";
                            leftOf: "leftOf";
                            above: "above";
                            below: "below";
                            noOverlap: "noOverlap";
                        }>;
                        of: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"alignedWith">;
                        of: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                        edge: z.ZodEnum<{
                            left: "left";
                            right: "right";
                            top: "top";
                            bottom: "bottom";
                            centreX: "centreX";
                            centreY: "centreY";
                        }>;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"inViewportHalf">;
                        half: z.ZodEnum<{
                            left: "left";
                            right: "right";
                        }>;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodEnum<{
                            widthAtMost: "widthAtMost";
                            widthAtLeast: "widthAtLeast";
                            heightAtMost: "heightAtMost";
                            heightAtLeast: "heightAtLeast";
                        }>;
                        px: z.ZodNumber;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"notCovered">;
                    }, z.core.$strict>], "op">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"fits">;
                    inside: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"state">;
                    test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        op: z.ZodEnum<{
                            disabled: "disabled";
                            selected: "selected";
                            checked: "checked";
                            expanded: "expanded";
                            pressed: "pressed";
                            focused: "focused";
                            focusWithin: "focusWithin";
                        }>;
                        by: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                        value: z.ZodBoolean;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"urlIs">;
                        path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                    }, z.core.$strict>], "op">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"accessible">;
                    test: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        op: z.ZodLiteral<"hasName">;
                        by: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                        name: z.ZodString;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"hasRole">;
                        by: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"contrastAtLeast">;
                        by: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                        ratio: z.ZodNumber;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"targetAtLeast">;
                        by: z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>;
                        px: z.ZodNumber;
                    }, z.core.$strict>, z.ZodObject<{
                        op: z.ZodLiteral<"axeRulePasses">;
                        rule: z.ZodEnum<{
                            label: "label";
                            list: "list";
                            listitem: "listitem";
                            "button-name": "button-name";
                            "link-name": "link-name";
                            "image-alt": "image-alt";
                            "input-image-alt": "input-image-alt";
                            "input-button-name": "input-button-name";
                            "select-name": "select-name";
                            "color-contrast": "color-contrast";
                            "aria-allowed-attr": "aria-allowed-attr";
                            "aria-required-attr": "aria-required-attr";
                            "aria-required-children": "aria-required-children";
                            "aria-required-parent": "aria-required-parent";
                            "aria-roles": "aria-roles";
                            "aria-valid-attr": "aria-valid-attr";
                            "aria-valid-attr-value": "aria-valid-attr-value";
                            "aria-hidden-focus": "aria-hidden-focus";
                            "aria-input-field-name": "aria-input-field-name";
                            "aria-toggle-field-name": "aria-toggle-field-name";
                            "frame-title": "frame-title";
                            "html-has-lang": "html-has-lang";
                            "html-lang-valid": "html-lang-valid";
                            "document-title": "document-title";
                            "nested-interactive": "nested-interactive";
                            "scrollable-region-focusable": "scrollable-region-focusable";
                            "target-size": "target-size";
                        }>;
                        within: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                            role: z.ZodEnum<{
                                code: "code";
                                region: "region";
                                time: "time";
                                search: "search";
                                link: "link";
                                none: "none";
                                status: "status";
                                note: "note";
                                table: "table";
                                row: "row";
                                list: "list";
                                option: "option";
                                form: "form";
                                group: "group";
                                heading: "heading";
                                checkbox: "checkbox";
                                button: "button";
                                strong: "strong";
                                banner: "banner";
                                alert: "alert";
                                document: "document";
                                definition: "definition";
                                application: "application";
                                log: "log";
                                directory: "directory";
                                alertdialog: "alertdialog";
                                article: "article";
                                blockquote: "blockquote";
                                caption: "caption";
                                cell: "cell";
                                columnheader: "columnheader";
                                combobox: "combobox";
                                complementary: "complementary";
                                contentinfo: "contentinfo";
                                deletion: "deletion";
                                dialog: "dialog";
                                emphasis: "emphasis";
                                feed: "feed";
                                figure: "figure";
                                generic: "generic";
                                grid: "grid";
                                gridcell: "gridcell";
                                img: "img";
                                insertion: "insertion";
                                listbox: "listbox";
                                listitem: "listitem";
                                main: "main";
                                marquee: "marquee";
                                math: "math";
                                meter: "meter";
                                menu: "menu";
                                menubar: "menubar";
                                menuitem: "menuitem";
                                menuitemcheckbox: "menuitemcheckbox";
                                menuitemradio: "menuitemradio";
                                navigation: "navigation";
                                paragraph: "paragraph";
                                presentation: "presentation";
                                progressbar: "progressbar";
                                radio: "radio";
                                radiogroup: "radiogroup";
                                rowgroup: "rowgroup";
                                rowheader: "rowheader";
                                scrollbar: "scrollbar";
                                searchbox: "searchbox";
                                separator: "separator";
                                slider: "slider";
                                spinbutton: "spinbutton";
                                subscript: "subscript";
                                superscript: "superscript";
                                switch: "switch";
                                tab: "tab";
                                tablist: "tablist";
                                tabpanel: "tabpanel";
                                term: "term";
                                textbox: "textbox";
                                timer: "timer";
                                toolbar: "toolbar";
                                tooltip: "tooltip";
                                tree: "tree";
                                treegrid: "treegrid";
                                treeitem: "treeitem";
                            }>;
                            name: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>, z.ZodObject<{
                            text: z.ZodString;
                            exact: z.ZodOptional<z.ZodLiteral<true>>;
                            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                        }, z.core.$strict>]>>;
                    }, z.core.$strict>], "op">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"focusTrap">;
                    dialog: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    opener: z.ZodUnion<readonly [z.ZodObject<{
                        role: z.ZodEnum<{
                            code: "code";
                            region: "region";
                            time: "time";
                            search: "search";
                            link: "link";
                            none: "none";
                            status: "status";
                            note: "note";
                            table: "table";
                            row: "row";
                            list: "list";
                            option: "option";
                            form: "form";
                            group: "group";
                            heading: "heading";
                            checkbox: "checkbox";
                            button: "button";
                            strong: "strong";
                            banner: "banner";
                            alert: "alert";
                            document: "document";
                            definition: "definition";
                            application: "application";
                            log: "log";
                            directory: "directory";
                            alertdialog: "alertdialog";
                            article: "article";
                            blockquote: "blockquote";
                            caption: "caption";
                            cell: "cell";
                            columnheader: "columnheader";
                            combobox: "combobox";
                            complementary: "complementary";
                            contentinfo: "contentinfo";
                            deletion: "deletion";
                            dialog: "dialog";
                            emphasis: "emphasis";
                            feed: "feed";
                            figure: "figure";
                            generic: "generic";
                            grid: "grid";
                            gridcell: "gridcell";
                            img: "img";
                            insertion: "insertion";
                            listbox: "listbox";
                            listitem: "listitem";
                            main: "main";
                            marquee: "marquee";
                            math: "math";
                            meter: "meter";
                            menu: "menu";
                            menubar: "menubar";
                            menuitem: "menuitem";
                            menuitemcheckbox: "menuitemcheckbox";
                            menuitemradio: "menuitemradio";
                            navigation: "navigation";
                            paragraph: "paragraph";
                            presentation: "presentation";
                            progressbar: "progressbar";
                            radio: "radio";
                            radiogroup: "radiogroup";
                            rowgroup: "rowgroup";
                            rowheader: "rowheader";
                            scrollbar: "scrollbar";
                            searchbox: "searchbox";
                            separator: "separator";
                            slider: "slider";
                            spinbutton: "spinbutton";
                            subscript: "subscript";
                            superscript: "superscript";
                            switch: "switch";
                            tab: "tab";
                            tablist: "tablist";
                            tabpanel: "tabpanel";
                            term: "term";
                            textbox: "textbox";
                            timer: "timer";
                            toolbar: "toolbar";
                            tooltip: "tooltip";
                            tree: "tree";
                            treegrid: "treegrid";
                            treeitem: "treeitem";
                        }>;
                        name: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        text: z.ZodString;
                        exact: z.ZodOptional<z.ZodLiteral<true>>;
                        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>]>;
                    tabs: z.ZodNumber;
                }, z.core.$strict>], "kind">>;
                id: z.ZodString;
                role: z.ZodEnum<{
                    member: "member";
                    admin: "admin";
                }>;
            }, z.core.$strict>>>;
            claims: z.ZodArray<z.ZodObject<{
                claimId: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
            app: z.ZodObject<{
                start: z.ZodString;
                port: z.ZodNumber;
                health: z.ZodString;
                pages: z.ZodArray<z.ZodString>;
                services: z.ZodArray<z.ZodString>;
                env: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    kind: z.ZodEnum<{
                        person: "person";
                        rovara_makes: "rovara_makes";
                        safe_fake: "safe_fake";
                    }>;
                }, z.core.$strict>>;
                framework: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            auth: z.ZodType<import("./project-profile.js").AuthFacts, unknown, z.core.$ZodTypeInternals<import("./project-profile.js").AuthFacts, unknown>>;
            signUp: z.ZodOptional<z.ZodObject<{
                roles: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    role: z.ZodEnum<{
                        member: "member";
                        admin: "admin";
                    }>;
                    how: z.ZodLiteral<"form">;
                    path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                    fields: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                    confirmByEmail: z.ZodBoolean;
                    setRole: z.ZodOptional<z.ZodObject<{
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    role: z.ZodEnum<{
                        member: "member";
                        admin: "admin";
                    }>;
                    how: z.ZodLiteral<"command">;
                    command: z.ZodObject<{
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>;
                }, z.core.$strict>], "how">>;
                mail: z.ZodOptional<z.ZodObject<{
                    hostEnv: z.ZodOptional<z.ZodString>;
                    portEnv: z.ZodOptional<z.ZodString>;
                    urlEnv: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        evalRequest: z.ZodOptional<z.ZodObject<{
            aiChange: z.ZodLiteral<true>;
            reason: z.ZodLiteral<"eval_hint">;
            evalPass: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            callsAlreadyUsed: z.ZodNumber;
            costAlreadyUsedMicros: z.ZodNumber;
        }, z.core.$strict>>;
        promptChecks: z.ZodOptional<z.ZodObject<{
            mode: z.ZodEnum<{
                run: "run";
                detect: "detect";
            }>;
            pass: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            digest: z.ZodOptional<z.ZodString>;
            checks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                proves: z.ZodArray<z.ZodString>;
                role: z.ZodEnum<{
                    proves: "proves";
                    guards: "guards";
                }>;
                input: z.ZodString;
                source: z.ZodEnum<{
                    drafted: "drafted";
                    project_eval: "project_eval";
                    golden_file: "golden_file";
                }>;
                sourceRef: z.ZodOptional<z.ZodString>;
                rules: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"rubric">;
                    text: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"contains">;
                    text: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"not_contains">;
                    text: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"regex">;
                    text: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"json_valid">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"max_chars">;
                    max: z.ZodNumber;
                }, z.core.$strict>], "kind">>;
            }, z.core.$strict>>>;
            runner: z.ZodOptional<z.ZodObject<{
                command: z.ZodArray<z.ZodString>;
                cwd: z.ZodOptional<z.ZodString>;
                file: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            only: z.ZodOptional<z.ZodArray<z.ZodString>>;
            notRun: z.ZodOptional<z.ZodEnum<{
                not_connected: "not_connected";
                timed_out: "timed_out";
                app_did_not_start: "app_did_not_start";
                checks_failed: "checks_failed";
                stopped: "stopped";
                no_ai_key: "no_ai_key";
                budget_not_held: "budget_not_held";
                provider_unavailable: "provider_unavailable";
                runner_missing: "runner_missing";
                runner_wrote_nothing: "runner_wrote_nothing";
                judge_unavailable: "judge_unavailable";
                model_not_known: "model_not_known";
                not_the_approved_checks: "not_the_approved_checks";
                no_fresh_sandbox: "no_fresh_sandbox";
                passes_used: "passes_used";
                no_install_recipe: "no_install_recipe";
            }>>;
            spentMicros: z.ZodOptional<z.ZodNumber>;
            access: z.ZodOptional<z.ZodObject<{
                row: z.ZodEnum<{
                    bedrock: "bedrock";
                    anthropic: "anthropic";
                    openai: "openai";
                    endpoint: "endpoint";
                    openrouter: "openrouter";
                    gemini: "gemini";
                    vertex: "vertex";
                }>;
                runsOn: z.ZodString;
                hold: z.ZodObject<{
                    company: z.ZodString;
                    project: z.ZodString;
                    selection: z.ZodString;
                    inputsDigest: z.ZodString;
                    maxCalls: z.ZodNumber;
                    maxCostMicros: z.ZodNumber;
                    claim: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>;
                judges: z.ZodArray<z.ZodObject<{
                    model: z.ZodString;
                    modelRoute: z.ZodObject<{
                        identity: z.ZodOptional<z.ZodObject<{
                            provider: z.ZodLiteral<"openrouter">;
                            sourceId: z.ZodString;
                            connectionRevision: z.ZodString;
                            modelId: z.ZodString;
                        }, z.core.$strict>>;
                        alias: z.ZodString;
                        api: z.ZodEnum<{
                            "anthropic-messages": "anthropic-messages";
                            "openai-responses": "openai-responses";
                            "openai-completions": "openai-completions";
                        }>;
                        catalog: z.ZodString;
                        limits: z.ZodOptional<z.ZodObject<{
                            contextWindow: z.ZodNumber;
                            maxOutputTokens: z.ZodNumber;
                        }, z.core.$strict>>;
                    }, z.core.$strict>;
                    keySlot: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        evalPromptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
            kind: z.ZodEnum<{
                function: "function";
                file: "file";
                variable: "variable";
                decorator: "decorator";
                yaml_key: "yaml_key";
            }>;
            symbol: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        evalGatewayUrl: z.ZodOptional<z.ZodString>;
        testEnvDetect: z.ZodOptional<z.ZodLiteral<true>>;
        testEnvRecipes: z.ZodOptional<z.ZodArray<z.ZodObject<{
            recipeId: z.ZodString;
            revision: z.ZodNumber;
            body: z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                label: z.ZodString;
                buildSystems: z.ZodArray<z.ZodString>;
                toolchains: z.ZodArray<z.ZodObject<{
                    tool: z.ZodString;
                    version: z.ZodString;
                }, z.core.$strict>>;
                setupCommands: z.ZodArray<z.ZodObject<{
                    cwd: z.ZodString;
                    executable: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    timeoutSeconds: z.ZodNumber;
                }, z.core.$strict>>;
                updateCommands: z.ZodArray<z.ZodObject<{
                    cwd: z.ZodString;
                    executable: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    timeoutSeconds: z.ZodNumber;
                }, z.core.$strict>>;
                checks: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                    }, z.core.$strict>;
                    kind: z.ZodEnum<{
                        other: "other";
                        build: "build";
                        security: "security";
                        test: "test";
                        lint: "lint";
                        typecheck: "typecheck";
                        migration: "migration";
                        smoke: "smoke";
                    }>;
                    reportPath: z.ZodOptional<z.ZodString>;
                    coveragePath: z.ZodOptional<z.ZodString>;
                    sarifPath: z.ZodOptional<z.ZodString>;
                    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>>;
                approvedHosts: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
                devcontainerBaseImage: z.ZodOptional<z.ZodString>;
                match: z.ZodObject<{
                    markerFiles: z.ZodArray<z.ZodEnum<{
                        [x: string]: string;
                    }>>;
                    registryHosts: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
                }, z.core.$strict>;
            }, z.core.$strict>;
        }, z.core.$strict>>>;
        testEnvironment: z.ZodOptional<z.ZodObject<{
            revision: z.ZodNumber;
            digest: z.ZodString;
            roundBudgetMin: z.ZodNumber;
            selection: z.ZodObject<{
                method: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    glob: z.ZodString;
                    tests: z.ZodArray<z.ZodString>;
                }, z.core.$strict>>>;
                alwaysRun: z.ZodArray<z.ZodString>;
                fullSuiteOn: z.ZodArray<z.ZodString>;
            }, z.core.$strict>;
            checks: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                kind: z.ZodEnum<{
                    other: "other";
                    build: "build";
                    security: "security";
                    test: "test";
                    lint: "lint";
                    typecheck: "typecheck";
                    migration: "migration";
                    smoke: "smoke";
                }>;
                repositoryId: z.ZodOptional<z.ZodString>;
                coveragePath: z.ZodOptional<z.ZodString>;
                selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            flakyRerun: z.ZodOptional<z.ZodLiteral<true>>;
            autoDerived: z.ZodOptional<z.ZodLiteral<true>>;
            lastNightlyFailures: z.ZodOptional<z.ZodArray<z.ZodString>>;
            coverageMap: z.ZodOptional<z.ZodObject<{
                builtAt: z.ZodString;
                files: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                kind: z.ZodEnum<{
                    identity: "identity";
                    email: "email";
                    search: "search";
                    other: "other";
                    stream: "stream";
                    queue: "queue";
                    database: "database";
                    cache: "cache";
                    object_store: "object_store";
                    cloud_api: "cloud_api";
                    model_endpoint: "model_endpoint";
                    http_api: "http_api";
                }>;
                family: z.ZodString;
                backing: z.ZodEnum<{
                    company: "company";
                    local: "local";
                    emulated: "emulated";
                    fake: "fake";
                }>;
                catalogId: z.ZodString;
                repository: z.ZodString;
                digest: z.ZodOptional<z.ZodString>;
                fake: z.ZodOptional<z.ZodObject<{
                    fixtureSetRef: z.ZodString;
                    unmatched: z.ZodLiteral<"fail">;
                }, z.core.$strict>>;
                company: z.ZodOptional<z.ZodObject<{
                    imageId: z.ZodString;
                    registry: z.ZodString;
                    repository: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>>;
                config: z.ZodObject<{
                    database: z.ZodOptional<z.ZodString>;
                    user: z.ZodOptional<z.ZodString>;
                    extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>;
                aliases: z.ZodArray<z.ZodString>;
                connect: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    template: z.ZodString;
                }, z.core.$strict>>;
                seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                    lock: z.ZodOptional<z.ZodObject<{
                        version: z.ZodLiteral<1>;
                        hash: z.ZodString;
                        from: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    fixturePath: z.ZodString;
                    sha256: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>]>>;
                reset: z.ZodEnum<{
                    fresh_per_round: "fresh_per_round";
                    between_checks: "between_checks";
                }>;
                aws: z.ZodOptional<z.ZodObject<{
                    services: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
                    region: z.ZodString;
                    resources: z.ZodOptional<z.ZodObject<{
                        provider: z.ZodEnum<{
                            cloudformation: "cloudformation";
                            terraform: "terraform";
                            cdk: "cdk";
                        }>;
                        path: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                neverBlock: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>>;
            baselineCandidates: z.ZodOptional<z.ZodArray<z.ZodObject<{
                sha: z.ZodString;
            }, z.core.$strict>>>;
            repositoryCoverageMap: z.ZodOptional<z.ZodObject<{
                builtAt: z.ZodString;
                entries: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    path: z.ZodString;
                    tests: z.ZodArray<z.ZodObject<{
                        repositoryId: z.ZodString;
                        id: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            repositoryBaselines: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        mutationCheck: z.ZodOptional<z.ZodObject<{
            setting: z.ZodEnum<{
                auto: "auto";
                always: "always";
            }>;
            ratedHighRisk: z.ZodOptional<z.ZodLiteral<true>>;
            remainingUsd: z.ZodOptional<z.ZodNumber>;
            expectedExtraUsd: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"publish">;
    payload: z.ZodObject<{
        project: z.ZodPreprocess<z.ZodObject<{
            name: z.ZodString;
            revision: z.ZodNumber;
            repositories: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                url: z.ZodString;
                path: z.ZodString;
                defaultBranch: z.ZodString;
                credentialRef: z.ZodString;
                codeBuildGates: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    projectName: z.ZodString;
                    timeoutMinutes: z.ZodNumber;
                }, z.core.$strict>>>;
                externalChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    provider: z.ZodString;
                    name: z.ZodString;
                    reference: z.ZodString;
                    timeoutMinutes: z.ZodNumber;
                }, z.core.$strict>>>;
                installationId: z.ZodOptional<z.ZodNumber>;
                githubRepositoryId: z.ZodOptional<z.ZodNumber>;
                role: z.ZodOptional<z.ZodEnum<{
                    code: "code";
                    meta: "meta";
                }>>;
                alsoCode: z.ZodOptional<z.ZodBoolean>;
                host: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"github">;
                    installationId: z.ZodOptional<z.ZodNumber>;
                    repositoryId: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodString;
                    provider: z.ZodOptional<z.ZodString>;
                    ref: z.ZodOptional<z.ZodString>;
                    installationId: z.ZodOptional<z.ZodNumber>;
                    repositoryId: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>]>>;
            }, z.core.$strict>>;
            setup: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            readiness: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            devcontainer: z.ZodOptional<z.ZodObject<{
                repository: z.ZodString;
                configPath: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            network: z.ZodOptional<z.ZodObject<{
                allowedDomains: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
            }, z.core.$strict>>;
            registries: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodType<{
                kind: "codeartifact";
                name: string;
                format: "npm" | "maven" | "pypi";
                domain: string;
                domainOwner: string;
                repository: string;
                region: string;
                scope?: string | undefined;
            }, unknown, z.core.$ZodTypeInternals<{
                kind: "codeartifact";
                name: string;
                format: "npm" | "maven" | "pypi";
                domain: string;
                domainOwner: string;
                repository: string;
                region: string;
                scope?: string | undefined;
            }, unknown>>>, unknown>>;
            orchestratorInstructions: z.ZodString;
            models: z.ZodOptional<z.ZodObject<{
                default: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                    label: z.ZodOptional<z.ZodString>;
                    lastCheck: z.ZodOptional<z.ZodObject<{
                        status: z.ZodEnum<{
                            ok: "ok";
                            failed: "failed";
                            unchecked: "unchecked";
                        }>;
                        class: z.ZodOptional<z.ZodEnum<{
                            unknown: "unknown";
                            "limit-or-rate-limited": "limit-or-rate-limited";
                            "key-rejected": "key-rejected";
                            "model-not-found": "model-not-found";
                            unreachable: "unreachable";
                            "request-rejected": "request-rejected";
                            "provider-outage": "provider-outage";
                            "secret-unreadable": "secret-unreadable";
                            "not-in-catalog": "not-in-catalog";
                        }>>;
                        checkedAt: z.ZodString;
                        acceptedReason: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
                approved: z.ZodArray<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                    label: z.ZodOptional<z.ZodString>;
                    lastCheck: z.ZodOptional<z.ZodObject<{
                        status: z.ZodEnum<{
                            ok: "ok";
                            failed: "failed";
                            unchecked: "unchecked";
                        }>;
                        class: z.ZodOptional<z.ZodEnum<{
                            unknown: "unknown";
                            "limit-or-rate-limited": "limit-or-rate-limited";
                            "key-rejected": "key-rejected";
                            "model-not-found": "model-not-found";
                            unreachable: "unreachable";
                            "request-rejected": "request-rejected";
                            "provider-outage": "provider-outage";
                            "secret-unreadable": "secret-unreadable";
                            "not-in-catalog": "not-in-catalog";
                        }>>;
                        checkedAt: z.ZodString;
                        acceptedReason: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            integrations: z.ZodOptional<z.ZodObject<{
                githubMcp: z.ZodOptional<z.ZodObject<{
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                connectors: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodDiscriminatedUnion<[z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"github">;
                    scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"linear">;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        teamId: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"jira">;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    identity: z.ZodOptional<z.ZodLiteral<"service">>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        cloudId: z.ZodGUID;
                        siteUrl: z.ZodOptional<z.ZodString>;
                        projectKey: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"asana">;
                    credentialRef: z.ZodString;
                    identity: z.ZodOptional<z.ZodLiteral<"service">>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectGid: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"mcp">;
                    endpoint: z.ZodString;
                    label: z.ZodString;
                    vendor: z.ZodString;
                    scopeNoun: z.ZodOptional<z.ZodString>;
                    permissionsHint: z.ZodOptional<z.ZodString>;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    auth: z.ZodOptional<z.ZodObject<{
                        header: z.ZodOptional<z.ZodString>;
                        prefix: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        values: z.ZodRecord<z.ZodString, z.ZodString>;
                    }, z.core.$strict>>;
                    bind: z.ZodOptional<z.ZodObject<{
                        required: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                        optional: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                    }, z.core.$strict>>;
                    itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    attributionKeys: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    scoping: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        mode: z.ZodLiteral<"credential">;
                        acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        mode: z.ZodLiteral<"ownership">;
                        itemNoun: z.ZodString;
                        itemNounPlural: z.ZodOptional<z.ZodString>;
                        references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
                        lookup: z.ZodObject<{
                            tool: z.ZodString;
                            argument: z.ZodString;
                            arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
                        }, z.core.$strict>;
                        field: z.ZodString;
                        equals: z.ZodString;
                        caseInsensitive: z.ZodOptional<z.ZodBoolean>;
                        parent: z.ZodOptional<z.ZodObject<{
                            field: z.ZodString;
                            maxDepth: z.ZodInt;
                        }, z.core.$strict>>;
                        maxLookups: z.ZodOptional<z.ZodInt>;
                        refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            tools: z.ZodArray<z.ZodString>;
                            arguments: z.ZodArray<z.ZodString>;
                            equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
                            message: z.ZodString;
                        }, z.core.$strict>>>;
                        require: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            tools: z.ZodArray<z.ZodString>;
                            argument: z.ZodString;
                            message: z.ZodString;
                        }, z.core.$strict>>>;
                        targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "mode">;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"sentry">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectSlug: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"datadog">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        tags: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"cloudwatch">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        region: z.ZodEnum<{
                            "us-east-1": "us-east-1";
                            "us-east-2": "us-east-2";
                            "us-west-1": "us-west-1";
                            "us-west-2": "us-west-2";
                            "af-south-1": "af-south-1";
                            "ap-east-1": "ap-east-1";
                            "ap-east-2": "ap-east-2";
                            "ap-south-1": "ap-south-1";
                            "ap-south-2": "ap-south-2";
                            "ap-northeast-1": "ap-northeast-1";
                            "ap-northeast-2": "ap-northeast-2";
                            "ap-northeast-3": "ap-northeast-3";
                            "ap-southeast-1": "ap-southeast-1";
                            "ap-southeast-2": "ap-southeast-2";
                            "ap-southeast-3": "ap-southeast-3";
                            "ap-southeast-4": "ap-southeast-4";
                            "ap-southeast-5": "ap-southeast-5";
                            "ap-southeast-6": "ap-southeast-6";
                            "ap-southeast-7": "ap-southeast-7";
                            "ca-central-1": "ca-central-1";
                            "ca-west-1": "ca-west-1";
                            "eu-central-1": "eu-central-1";
                            "eu-central-2": "eu-central-2";
                            "eu-west-1": "eu-west-1";
                            "eu-west-2": "eu-west-2";
                            "eu-west-3": "eu-west-3";
                            "eu-north-1": "eu-north-1";
                            "eu-south-1": "eu-south-1";
                            "eu-south-2": "eu-south-2";
                            "il-central-1": "il-central-1";
                            "me-central-1": "me-central-1";
                            "me-south-1": "me-south-1";
                            "mx-central-1": "mx-central-1";
                            "sa-east-1": "sa-east-1";
                            "cn-north-1": "cn-north-1";
                            "cn-northwest-1": "cn-northwest-1";
                            "us-gov-east-1": "us-gov-east-1";
                            "us-gov-west-1": "us-gov-west-1";
                        }>;
                        logGroupPrefixes: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        alarmNamePrefix: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"github-actions">;
                    scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"grafana">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        folderUids: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        datasourceUid: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"vercel">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectId: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"pagerduty">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        serviceIds: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>], "type">, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodString;
                }, z.core.$loose>]>>>;
            }, z.core.$strict>>;
            actionPolicy: z.ZodOptional<z.ZodObject<{
                rules: z.ZodArray<z.ZodObject<{
                    tool: z.ZodString;
                    connector: z.ZodOptional<z.ZodString>;
                    whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    outcome: z.ZodOptional<z.ZodEnum<{
                        allow: "allow";
                        ask: "ask";
                        deny: "deny";
                    }>>;
                    treatAs: z.ZodOptional<z.ZodEnum<{
                        read: "read";
                        create: "create";
                        change: "change";
                        destructive: "destructive";
                    }>>;
                    reason: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            developerTasks: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodDefault<z.ZodBoolean>;
                share: z.ZodDefault<z.ZodEnum<{
                    optional: "optional";
                    required: "required";
                }>>;
                shareMode: z.ZodDefault<z.ZodObject<{
                    default: z.ZodDefault<z.ZodEnum<{
                        view: "view";
                        continue: "continue";
                    }>>;
                    allowContinue: z.ZodDefault<z.ZodBoolean>;
                }, z.core.$strict>>;
                channelMembersMayUse: z.ZodDefault<z.ZodBoolean>;
                optionalWorkflowChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                    repo: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>>;
                e2eBaselineRound: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
            e2e: z.ZodOptional<z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                policyRevision: z.ZodNumber;
                executionMode: z.ZodLiteral<"trusted-scenarios">;
                baselineScenarioIds: z.ZodArray<z.ZodString>;
                targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"web">;
                    browser: z.ZodEnum<{
                        chromium: "chromium";
                        firefox: "firefox";
                        webkit: "webkit";
                    }>;
                    viewport: z.ZodObject<{
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"api">;
                    protocol: z.ZodLiteral<"http">;
                    originRef: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"mobile">;
                    os: z.ZodEnum<{
                        android: "android";
                        ios: "ios";
                    }>;
                    appId: z.ZodString;
                    deviceProfileId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"desktop">;
                    os: z.ZodEnum<{
                        linux: "linux";
                        macos: "macos";
                        windows: "windows";
                    }>;
                    driver: z.ZodEnum<{
                        electron: "electron";
                        native: "native";
                    }>;
                    appId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"contract">;
                    requestedTargetId: z.ZodString;
                    adapterProfileId: z.ZodString;
                }, z.core.$strict>], "kind">>;
                defaultSandboxProfileId: z.ZodString;
                fallback: z.ZodLiteral<"mock-unconnected">;
                modelRouteRevision: z.ZodNullable<z.ZodString>;
                capture: z.ZodObject<{
                    screenshots: z.ZodBoolean;
                    traces: z.ZodBoolean;
                    video: z.ZodBoolean;
                    downloads: z.ZodBoolean;
                    screenshotMode: z.ZodOptional<z.ZodEnum<{
                        failed: "failed";
                        all: "all";
                    }>>;
                    apiSamples: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>;
                limits: z.ZodObject<{
                    runTimeoutMs: z.ZodNumber;
                    startupTimeoutMs: z.ZodNumber;
                    preparationTimeoutMs: z.ZodNumber;
                    caseTimeoutMs: z.ZodNumber;
                    maxActionsPerCase: z.ZodNumber;
                    maxModelRequests: z.ZodNumber;
                    maxInputTokens: z.ZodNumber;
                    maxOutputTokens: z.ZodNumber;
                    maxSpendUsd: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            specTarget: z.ZodOptional<z.ZodObject<{
                where: z.ZodDefault<z.ZodEnum<{
                    meta_repo: "meta_repo";
                    code_repo: "code_repo";
                    pr_description: "pr_description";
                }>>;
                pathTemplate: z.ZodOptional<z.ZodString>;
                format: z.ZodDefault<z.ZodString>;
                templatePath: z.ZodOptional<z.ZodString>;
                when: z.ZodDefault<z.ZodEnum<{
                    always: "always";
                    features: "features";
                    medium_and_large: "medium_and_large";
                    on_request: "on_request";
                }>>;
                linkStyle: z.ZodDefault<z.ZodEnum<{
                    together: "together";
                    spec_first: "spec_first";
                }>>;
                checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            }, z.core.$strict>>;
            generalFakes: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodBoolean;
                services: z.ZodArray<z.ZodObject<{
                    variable: z.ZodString;
                    spec: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            afterMergeWatch: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodBoolean;
                windowMinutes: z.ZodOptional<z.ZodNumber>;
                environments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                revert: z.ZodOptional<z.ZodEnum<{
                    report_only: "report_only";
                    offer_revert: "offer_revert";
                }>>;
            }, z.core.$strict>>;
            promptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
                repo: z.ZodString;
                path: z.ZodString;
                kind: z.ZodEnum<{
                    function: "function";
                    file: "file";
                    variable: "variable";
                    decorator: "decorator";
                    yaml_key: "yaml_key";
                }>;
                symbol: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>>;
            origins: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
                checks: "checks";
                setup: "setup";
                sources: "sources";
                network: "network";
                repositories: "repositories";
                devcontainer: "devcontainer";
                knowledge: "knowledge";
                intake: "intake";
                specTarget: "specTarget";
                readiness: "readiness";
            }> & z.core.$partial, z.ZodEnum<{
                file: "file";
                agent: "agent";
                person: "person";
            }>>>;
        }, z.core.$strict>, unknown>;
        repository: z.ZodString;
        title: z.ZodString;
        body: z.ZodOptional<z.ZodString>;
        headBranch: z.ZodString;
        repositoryGrant: z.ZodString;
        mode: z.ZodDefault<z.ZodEnum<{
            replace: "replace";
            create: "create";
            revert: "revert";
        }>>;
        targetPullRequestNumber: z.ZodOptional<z.ZodNumber>;
        revertCommit: z.ZodOptional<z.ZodString>;
        reportChecks: z.ZodOptional<z.ZodLiteral<true>>;
        candidateTreeSha: z.ZodOptional<z.ZodString>;
        publicationMode: z.ZodOptional<z.ZodEnum<{
            COMMITTED_HEAD: "COMMITTED_HEAD";
            CHECKED_TREE: "CHECKED_TREE";
        }>>;
        publicationContextDigest: z.ZodOptional<z.ZodString>;
        egressPolicy: z.ZodOptional<z.ZodObject<{
            phase: z.ZodEnum<{
                open: "open";
                restricted: "restricted";
            }>;
            hosts: z.ZodArray<z.ZodString>;
            blocked: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        candidateCommitSha: z.ZodOptional<z.ZodString>;
        workflowBaseCommit: z.ZodOptional<z.ZodString>;
        attribution: z.ZodOptional<z.ZodObject<{
            requester: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                state: z.ZodLiteral<"named">;
                name: z.ZodString;
                ref: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"former">;
            }, z.core.$strict>]>>;
            approver: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                state: z.ZodLiteral<"named">;
                name: z.ZodString;
                ref: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"former">;
            }, z.core.$strict>]>>;
            auditUrl: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        loginBypassReleased: z.ZodOptional<z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            kind: z.ZodEnum<{
                auth_skip_flag: "auth_skip_flag";
                dev_sign_in_route: "dev_sign_in_route";
                session_signing_import: "session_signing_import";
                session_helper_file: "session_helper_file";
                stand_in_switch: "stand_in_switch";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"maintain">;
    payload: z.ZodObject<{
        action: z.ZodEnum<{
            append: "append";
            sync: "sync";
        }>;
        egressPolicy: z.ZodOptional<z.ZodObject<{
            phase: z.ZodEnum<{
                open: "open";
                restricted: "restricted";
            }>;
            hosts: z.ZodArray<z.ZodString>;
            blocked: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        project: z.ZodPreprocess<z.ZodObject<{
            name: z.ZodString;
            revision: z.ZodNumber;
            repositories: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                url: z.ZodString;
                path: z.ZodString;
                defaultBranch: z.ZodString;
                credentialRef: z.ZodString;
                codeBuildGates: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    projectName: z.ZodString;
                    timeoutMinutes: z.ZodNumber;
                }, z.core.$strict>>>;
                externalChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    provider: z.ZodString;
                    name: z.ZodString;
                    reference: z.ZodString;
                    timeoutMinutes: z.ZodNumber;
                }, z.core.$strict>>>;
                installationId: z.ZodOptional<z.ZodNumber>;
                githubRepositoryId: z.ZodOptional<z.ZodNumber>;
                role: z.ZodOptional<z.ZodEnum<{
                    code: "code";
                    meta: "meta";
                }>>;
                alsoCode: z.ZodOptional<z.ZodBoolean>;
                host: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"github">;
                    installationId: z.ZodOptional<z.ZodNumber>;
                    repositoryId: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodString;
                    provider: z.ZodOptional<z.ZodString>;
                    ref: z.ZodOptional<z.ZodString>;
                    installationId: z.ZodOptional<z.ZodNumber>;
                    repositoryId: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>]>>;
            }, z.core.$strict>>;
            setup: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            readiness: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            devcontainer: z.ZodOptional<z.ZodObject<{
                repository: z.ZodString;
                configPath: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            network: z.ZodOptional<z.ZodObject<{
                allowedDomains: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
            }, z.core.$strict>>;
            registries: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodType<{
                kind: "codeartifact";
                name: string;
                format: "npm" | "maven" | "pypi";
                domain: string;
                domainOwner: string;
                repository: string;
                region: string;
                scope?: string | undefined;
            }, unknown, z.core.$ZodTypeInternals<{
                kind: "codeartifact";
                name: string;
                format: "npm" | "maven" | "pypi";
                domain: string;
                domainOwner: string;
                repository: string;
                region: string;
                scope?: string | undefined;
            }, unknown>>>, unknown>>;
            orchestratorInstructions: z.ZodString;
            models: z.ZodOptional<z.ZodObject<{
                default: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                    label: z.ZodOptional<z.ZodString>;
                    lastCheck: z.ZodOptional<z.ZodObject<{
                        status: z.ZodEnum<{
                            ok: "ok";
                            failed: "failed";
                            unchecked: "unchecked";
                        }>;
                        class: z.ZodOptional<z.ZodEnum<{
                            unknown: "unknown";
                            "limit-or-rate-limited": "limit-or-rate-limited";
                            "key-rejected": "key-rejected";
                            "model-not-found": "model-not-found";
                            unreachable: "unreachable";
                            "request-rejected": "request-rejected";
                            "provider-outage": "provider-outage";
                            "secret-unreadable": "secret-unreadable";
                            "not-in-catalog": "not-in-catalog";
                        }>>;
                        checkedAt: z.ZodString;
                        acceptedReason: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
                approved: z.ZodArray<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                    thinkingLevel: z.ZodOptional<z.ZodEnum<{
                        off: "off";
                        minimal: "minimal";
                        low: "low";
                        medium: "medium";
                        high: "high";
                        xhigh: "xhigh";
                    }>>;
                    label: z.ZodOptional<z.ZodString>;
                    lastCheck: z.ZodOptional<z.ZodObject<{
                        status: z.ZodEnum<{
                            ok: "ok";
                            failed: "failed";
                            unchecked: "unchecked";
                        }>;
                        class: z.ZodOptional<z.ZodEnum<{
                            unknown: "unknown";
                            "limit-or-rate-limited": "limit-or-rate-limited";
                            "key-rejected": "key-rejected";
                            "model-not-found": "model-not-found";
                            unreachable: "unreachable";
                            "request-rejected": "request-rejected";
                            "provider-outage": "provider-outage";
                            "secret-unreadable": "secret-unreadable";
                            "not-in-catalog": "not-in-catalog";
                        }>>;
                        checkedAt: z.ZodString;
                        acceptedReason: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            integrations: z.ZodOptional<z.ZodObject<{
                githubMcp: z.ZodOptional<z.ZodObject<{
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                connectors: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodDiscriminatedUnion<[z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"github">;
                    scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"linear">;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        teamId: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"jira">;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    identity: z.ZodOptional<z.ZodLiteral<"service">>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        cloudId: z.ZodGUID;
                        siteUrl: z.ZodOptional<z.ZodString>;
                        projectKey: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"asana">;
                    credentialRef: z.ZodString;
                    identity: z.ZodOptional<z.ZodLiteral<"service">>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectGid: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"mcp">;
                    endpoint: z.ZodString;
                    label: z.ZodString;
                    vendor: z.ZodString;
                    scopeNoun: z.ZodOptional<z.ZodString>;
                    permissionsHint: z.ZodOptional<z.ZodString>;
                    credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                    auth: z.ZodOptional<z.ZodObject<{
                        header: z.ZodOptional<z.ZodString>;
                        prefix: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        values: z.ZodRecord<z.ZodString, z.ZodString>;
                    }, z.core.$strict>>;
                    bind: z.ZodOptional<z.ZodObject<{
                        required: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                        optional: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                    }, z.core.$strict>>;
                    itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    attributionKeys: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    scoping: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        mode: z.ZodLiteral<"credential">;
                        acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
                    }, z.core.$strict>, z.ZodObject<{
                        mode: z.ZodLiteral<"ownership">;
                        itemNoun: z.ZodString;
                        itemNounPlural: z.ZodOptional<z.ZodString>;
                        references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
                        lookup: z.ZodObject<{
                            tool: z.ZodString;
                            argument: z.ZodString;
                            arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
                        }, z.core.$strict>;
                        field: z.ZodString;
                        equals: z.ZodString;
                        caseInsensitive: z.ZodOptional<z.ZodBoolean>;
                        parent: z.ZodOptional<z.ZodObject<{
                            field: z.ZodString;
                            maxDepth: z.ZodInt;
                        }, z.core.$strict>>;
                        maxLookups: z.ZodOptional<z.ZodInt>;
                        refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            tools: z.ZodArray<z.ZodString>;
                            arguments: z.ZodArray<z.ZodString>;
                            equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
                            message: z.ZodString;
                        }, z.core.$strict>>>;
                        require: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            tools: z.ZodArray<z.ZodString>;
                            argument: z.ZodString;
                            message: z.ZodString;
                        }, z.core.$strict>>>;
                        targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>], "mode">;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                    attribution: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"sentry">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectSlug: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"datadog">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        tags: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"cloudwatch">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        region: z.ZodEnum<{
                            "us-east-1": "us-east-1";
                            "us-east-2": "us-east-2";
                            "us-west-1": "us-west-1";
                            "us-west-2": "us-west-2";
                            "af-south-1": "af-south-1";
                            "ap-east-1": "ap-east-1";
                            "ap-east-2": "ap-east-2";
                            "ap-south-1": "ap-south-1";
                            "ap-south-2": "ap-south-2";
                            "ap-northeast-1": "ap-northeast-1";
                            "ap-northeast-2": "ap-northeast-2";
                            "ap-northeast-3": "ap-northeast-3";
                            "ap-southeast-1": "ap-southeast-1";
                            "ap-southeast-2": "ap-southeast-2";
                            "ap-southeast-3": "ap-southeast-3";
                            "ap-southeast-4": "ap-southeast-4";
                            "ap-southeast-5": "ap-southeast-5";
                            "ap-southeast-6": "ap-southeast-6";
                            "ap-southeast-7": "ap-southeast-7";
                            "ca-central-1": "ca-central-1";
                            "ca-west-1": "ca-west-1";
                            "eu-central-1": "eu-central-1";
                            "eu-central-2": "eu-central-2";
                            "eu-west-1": "eu-west-1";
                            "eu-west-2": "eu-west-2";
                            "eu-west-3": "eu-west-3";
                            "eu-north-1": "eu-north-1";
                            "eu-south-1": "eu-south-1";
                            "eu-south-2": "eu-south-2";
                            "il-central-1": "il-central-1";
                            "me-central-1": "me-central-1";
                            "me-south-1": "me-south-1";
                            "mx-central-1": "mx-central-1";
                            "sa-east-1": "sa-east-1";
                            "cn-north-1": "cn-north-1";
                            "cn-northwest-1": "cn-northwest-1";
                            "us-gov-east-1": "us-gov-east-1";
                            "us-gov-west-1": "us-gov-west-1";
                        }>;
                        logGroupPrefixes: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        alarmNamePrefix: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"github-actions">;
                    scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"grafana">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        folderUids: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        datasourceUid: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"vercel">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        projectId: z.ZodString;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodLiteral<"pagerduty">;
                    credentialRef: z.ZodString;
                    scopes: z.ZodArray<z.ZodObject<{
                        alias: z.ZodString;
                        serviceIds: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>>;
                    tools: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        access: z.ZodEnum<{
                            read: "read";
                            write: "write";
                        }>;
                        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                        description: z.ZodOptional<z.ZodString>;
                        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>], "type">, z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodString;
                }, z.core.$loose>]>>>;
            }, z.core.$strict>>;
            actionPolicy: z.ZodOptional<z.ZodObject<{
                rules: z.ZodArray<z.ZodObject<{
                    tool: z.ZodString;
                    connector: z.ZodOptional<z.ZodString>;
                    whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    outcome: z.ZodOptional<z.ZodEnum<{
                        allow: "allow";
                        ask: "ask";
                        deny: "deny";
                    }>>;
                    treatAs: z.ZodOptional<z.ZodEnum<{
                        read: "read";
                        create: "create";
                        change: "change";
                        destructive: "destructive";
                    }>>;
                    reason: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            developerTasks: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodDefault<z.ZodBoolean>;
                share: z.ZodDefault<z.ZodEnum<{
                    optional: "optional";
                    required: "required";
                }>>;
                shareMode: z.ZodDefault<z.ZodObject<{
                    default: z.ZodDefault<z.ZodEnum<{
                        view: "view";
                        continue: "continue";
                    }>>;
                    allowContinue: z.ZodDefault<z.ZodBoolean>;
                }, z.core.$strict>>;
                channelMembersMayUse: z.ZodDefault<z.ZodBoolean>;
                optionalWorkflowChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    command: z.ZodObject<{
                        cwd: z.ZodString;
                        executable: z.ZodString;
                        args: z.ZodArray<z.ZodString>;
                        timeoutSeconds: z.ZodNumber;
                        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>;
                    repo: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>>;
                e2eBaselineRound: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
            e2e: z.ZodOptional<z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                policyRevision: z.ZodNumber;
                executionMode: z.ZodLiteral<"trusted-scenarios">;
                baselineScenarioIds: z.ZodArray<z.ZodString>;
                targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"web">;
                    browser: z.ZodEnum<{
                        chromium: "chromium";
                        firefox: "firefox";
                        webkit: "webkit";
                    }>;
                    viewport: z.ZodObject<{
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"api">;
                    protocol: z.ZodLiteral<"http">;
                    originRef: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"mobile">;
                    os: z.ZodEnum<{
                        android: "android";
                        ios: "ios";
                    }>;
                    appId: z.ZodString;
                    deviceProfileId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"desktop">;
                    os: z.ZodEnum<{
                        linux: "linux";
                        macos: "macos";
                        windows: "windows";
                    }>;
                    driver: z.ZodEnum<{
                        electron: "electron";
                        native: "native";
                    }>;
                    appId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                    kind: z.ZodLiteral<"contract">;
                    requestedTargetId: z.ZodString;
                    adapterProfileId: z.ZodString;
                }, z.core.$strict>], "kind">>;
                defaultSandboxProfileId: z.ZodString;
                fallback: z.ZodLiteral<"mock-unconnected">;
                modelRouteRevision: z.ZodNullable<z.ZodString>;
                capture: z.ZodObject<{
                    screenshots: z.ZodBoolean;
                    traces: z.ZodBoolean;
                    video: z.ZodBoolean;
                    downloads: z.ZodBoolean;
                    screenshotMode: z.ZodOptional<z.ZodEnum<{
                        failed: "failed";
                        all: "all";
                    }>>;
                    apiSamples: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>;
                limits: z.ZodObject<{
                    runTimeoutMs: z.ZodNumber;
                    startupTimeoutMs: z.ZodNumber;
                    preparationTimeoutMs: z.ZodNumber;
                    caseTimeoutMs: z.ZodNumber;
                    maxActionsPerCase: z.ZodNumber;
                    maxModelRequests: z.ZodNumber;
                    maxInputTokens: z.ZodNumber;
                    maxOutputTokens: z.ZodNumber;
                    maxSpendUsd: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            specTarget: z.ZodOptional<z.ZodObject<{
                where: z.ZodDefault<z.ZodEnum<{
                    meta_repo: "meta_repo";
                    code_repo: "code_repo";
                    pr_description: "pr_description";
                }>>;
                pathTemplate: z.ZodOptional<z.ZodString>;
                format: z.ZodDefault<z.ZodString>;
                templatePath: z.ZodOptional<z.ZodString>;
                when: z.ZodDefault<z.ZodEnum<{
                    always: "always";
                    features: "features";
                    medium_and_large: "medium_and_large";
                    on_request: "on_request";
                }>>;
                linkStyle: z.ZodDefault<z.ZodEnum<{
                    together: "together";
                    spec_first: "spec_first";
                }>>;
                checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            }, z.core.$strict>>;
            generalFakes: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodBoolean;
                services: z.ZodArray<z.ZodObject<{
                    variable: z.ZodString;
                    spec: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            afterMergeWatch: z.ZodOptional<z.ZodObject<{
                enabled: z.ZodBoolean;
                windowMinutes: z.ZodOptional<z.ZodNumber>;
                environments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                revert: z.ZodOptional<z.ZodEnum<{
                    report_only: "report_only";
                    offer_revert: "offer_revert";
                }>>;
            }, z.core.$strict>>;
            promptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
                repo: z.ZodString;
                path: z.ZodString;
                kind: z.ZodEnum<{
                    function: "function";
                    file: "file";
                    variable: "variable";
                    decorator: "decorator";
                    yaml_key: "yaml_key";
                }>;
                symbol: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>>;
            origins: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
                checks: "checks";
                setup: "setup";
                sources: "sources";
                network: "network";
                repositories: "repositories";
                devcontainer: "devcontainer";
                knowledge: "knowledge";
                intake: "intake";
                specTarget: "specTarget";
                readiness: "readiness";
            }> & z.core.$partial, z.ZodEnum<{
                file: "file";
                agent: "agent";
                person: "person";
            }>>>;
        }, z.core.$strict>, unknown>;
        repository: z.ZodString;
        pullRequestNumber: z.ZodNumber;
        headBranch: z.ZodString;
        baseBranch: z.ZodString;
        expectedHeadCommit: z.ZodString;
        repositoryGrant: z.ZodString;
        workflowCandidateTreeSha: z.ZodOptional<z.ZodString>;
        workflowBaseCommit: z.ZodOptional<z.ZodString>;
        workflowFix: z.ZodOptional<z.ZodObject<{
            source: z.ZodEnum<{
                conflict: "conflict";
                tests: "tests";
                ci: "ci";
                feedback: "feedback";
            }>;
            startFrom: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        workflowSync: z.ZodOptional<z.ZodObject<{
            baseCommit: z.ZodString;
            expectedHeadCommit: z.ZodString;
        }, z.core.$strict>>;
        lockfiles: z.ZodOptional<z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            argv: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>>;
        workflowMergeBase: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"cancel">;
    payload: z.ZodObject<{
        targetOperationId: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"steer">;
    payload: z.ZodObject<{
        targetOperationId: z.ZodString;
        messageId: z.ZodString;
        step: z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            SETUP: "SETUP";
        }>;
        authority: z.ZodEnum<{
            owner_instruction: "owner_instruction";
            information: "information";
        }>;
        sender: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"peek">;
    payload: z.ZodObject<{
        maxPatchBytes: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"resume">;
    payload: z.ZodObject<{}, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    protocolVersion: z.ZodLiteral<1>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    callbackCapability: z.ZodString;
    kind: z.ZodLiteral<"close">;
    payload: z.ZodObject<{}, z.core.$strict>;
}, z.core.$strict>], "kind">;
export declare const WorkerAcknowledgementSchema: z.ZodObject<{
    accepted: z.ZodBoolean;
    operationId: z.ZodString;
    status: z.ZodString;
}, z.core.$strict>;
export type WorkerInvocation = z.infer<typeof WorkerInvocationSchema>;
