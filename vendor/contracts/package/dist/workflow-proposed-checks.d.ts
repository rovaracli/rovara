import { z } from "zod";
import { type WorkflowCheck } from "./task-workflow.js";
import { type WorkflowCheckProposal } from "./task-workflow-node.js";
import { type WorkflowCheckExpectOnBase } from "./workflow-check-input.js";
export { WORKFLOW_BUILTIN_CHECK_KINDS, WORKFLOW_BUILTIN_CHECK_TEXT_MAX, WORKFLOW_BUILTIN_CHECK_VERBS, WORKFLOW_FEEDBACK_CHECK_COMMAND_MAX, WORKFLOW_PROPOSED_CHECK_DEFAULT_TIMEOUT_SECONDS, WorkflowBuiltinCheckInputSchema, WorkflowCheckExpectOnBaseSchema, WorkflowProposedCheckInputSchema, builtinFileCheckCommand, builtinFileCheckOf, builtinFileCheckShapeOf, feedbackReplacementCheckProblem, HIDDEN_CHARACTER_CLASS, hasControlCharacter, hasHiddenCharacter, proposedCheckExecutableAllowed, proposedCheckProblem, type WorkflowBuiltinCheckInput, type WorkflowBuiltinCheckKind, type WorkflowCheckExpectOnBase, type WorkflowProposedCheckInput, } from "./workflow-check-input.js";
/** The note shown when a plan's `agentx-checks` block is malformed or over a limit. */
export declare const WORKFLOW_PROPOSED_CHECKS_UNREADABLE = "Rovara could not read the proposed checks";
/** A plan document's check: a command, or a built-in file check; either one says which claims it proves and may predict its result on the unchanged code. */
export declare const PlanCheckExtras: {
    proves: z.ZodArray<z.ZodString>;
    expectOnBase: z.ZodOptional<z.ZodEnum<{
        pass: "pass";
        fail: "fail";
    }>>;
};
/**
 * What a planner is told about the number of checks, in every prompt that asks for checks (the plan quality list and the revision): the cap, and that one run of a test suite proves many claims.
 * Pinned by a test so the number in the sentence is the real cap.
 */
export declare const PROPOSED_CHECKS_LIMIT_ADVICE: string;
/** The 1-based position a `proves` entry `nc<N>` names in a plan's Not changing list; undefined for anything else. */
export declare function notChangingReference(id: string): number | undefined;
/** True when `id` names one of the first `count` Not changing entries (`nc1` ... `nc<count>`). */
export declare function isNotChangingReference(id: string, count: number): boolean;
/**
 * Plain-English problems with line breaks and other control characters in a raw `checks` object (as the planner wrote
 * it), so the worker's format retry can name them. Anything that is not the expected shape is left for the schema.
 */
export declare function proposedCheckTextIssues(rawChecks: unknown): string[];
/** The content of the text's last fenced block whose info string is exactly `infoString`; null for an unclosed one. */
export declare function lastFencedBlock(text: string, infoString: string): string | null | undefined;
/** The text with the content of its last fenced block whose info string is `infoString` replaced; unchanged when there is none or it is not closed. */
export declare function replaceLastFencedBlock(text: string, infoString: string, content: string): string;
/** `lastFencedBlock`, with the fallback of `chosenFence` when the answer has no block with that info string. */
export declare function lastFencedBlockOrJson(text: string, infoString: string, accepts: (content: string) => boolean): string | null | undefined;
/** `replaceLastFencedBlock` for the block `lastFencedBlockOrJson` reads; the fence keeps its own label. */
export declare function replaceLastFencedBlockOrJson(text: string, infoString: string, accepts: (content: string) => boolean, content: string): string;
/** What `extractProposedChecks` reads besides the checks: the registered repositories and the project's own checks. */
export interface ProposedChecksInput {
    repositoryPaths: string[];
    required: WorkflowCheck[];
    optionalCount?: number;
}
/** A plan document's checks also say which claims each one proves; every ID must be one of `claimIds`. */
export interface ProposedChecksWithProvesInput extends ProposedChecksInput {
    allowProves: true;
    claimIds: ReadonlySet<string>;
    /** How many Not changing entries the plan has: `proves` may also hold `nc1` ... `nc<notChangingCount>`. */
    notChangingCount?: number;
}
export declare function extractProposedChecks(json: unknown, input: ProposedChecksWithProvesInput): WorkflowCheckProposal & {
    proves: Record<string, string[]>;
    expectOnBase?: Record<string, WorkflowCheckExpectOnBase>;
    checksCutFrom?: number;
};
export declare function extractProposedChecks(json: unknown, input: ProposedChecksInput): WorkflowCheckProposal;
/** The checks a coding plan proposes in its last `agentx-checks` block; no block proposes nothing, an unclosed or malformed one is unreadable. */
export declare function parseProposedChecks(plan: string, input: ProposedChecksInput): WorkflowCheckProposal;
