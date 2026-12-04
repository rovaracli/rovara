import { type ErrorRef } from "./live-interaction.js";
/**
 * The fixed code of a blocked step: the key of the sentence in `WORKFLOW_BLOCK_REASONS` it carries, in upper snake case (`liveSteerReapprovalRevise` is `LIVE_STEER_REAPPROVAL_REVISE`). A reason that is not
 * one of the fixed sentences (it may carry a name or a message from outside) gives the general code: the text is never turned into a code.
 */
export declare function workflowBlockCode(blockReason: string | undefined): string;
/** A blocked step: the task, why (as a fixed code) and when. */
export declare function workflowBlockErrorRef(input: {
    taskId: string;
    blockReason: string | undefined;
    at: string;
}): ErrorRef | undefined;
