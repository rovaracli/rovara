import { type SetupProposal } from "./setup-proposal.js";
/** The label a worker puts on the fenced block that carries its answer. */
export declare const SETUP_PROPOSAL_INFO_STRING = "agentx-setup-proposal";
/** The raw answer a proposal is read from is never larger than this. */
export declare const SETUP_PROPOSAL_ANSWER_MAX_BYTES = 262144;
export interface SetupProposalContext {
    /** The project revision the proposal was made for: the caller's, never the model's. */
    basedOnRevision: number;
    /**
     * The project's repositories as the reader knows them. `commit` (the worker's: what it cloned) replaces any commit a citation names; the broker has none and keeps the
     * worker's. `url`, when known, lets a proposal to "add" a repository the project already has be left out.
     */
    repositories: ReadonlyArray<{
        name: string;
        commit?: string | undefined;
        url?: string | undefined;
    }>;
    /** The meta repository, when the project has one: its name and the commit the agent read it at. */
    metaRepo?: {
        name: string;
        commit: string;
    } | undefined;
}
export type SetupProposalReading = {
    ok: true;
    proposal: SetupProposal;
} | {
    ok: false;
    errors: string[];
};
/**
 * Reads a model's answer (already parsed from JSON) as a proposal. Lenient about what the model adds, strict about what it keeps. `ok: false` only when the answer is not an
 * object, or has nothing a person could use.
 */
export declare function sanitizeSetupProposal(raw: unknown, context: SetupProposalContext): SetupProposalReading;
/**
 * The JSON in the LAST block fenced with the setup-proposal label of a model's final message, parsed; undefined when there is none or it is not JSON or is too large.
 * Anything outside the block is ignored: it is chat, not the proposal.
 */
export declare function setupProposalAnswerOf(text: string): unknown;
