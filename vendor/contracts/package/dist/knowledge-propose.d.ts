import { z } from "zod";
/** Who proposed: an AI tool outside Rovara (the MCP `team_propose` tool) or one of Rovara's own agents (the worker's `knowledge_propose` tool). Shown on the card as "proposed by <agent|tool>". */
export declare const KNOWLEDGE_PROPOSERS: readonly ["tool", "agent"];
export type KnowledgeProposer = (typeof KNOWLEDGE_PROPOSERS)[number];
/** The company switch's one fixed sentence (owner decision 2026-11-17): every MCP knowledge and wiki tool answers exactly this while "Knowledge stays in Rovara" is on. Rovara's own agents are not affected. */
export declare const KNOWLEDGE_STAYS_SENTENCE = "Your company keeps team knowledge inside Rovara.";
/**
 * What a wiki read answers to a caller that is not the Rovara web app (an AI tool outside Rovara: `wiki_list`, `wiki_read`) while the company switch is on: this status, the reason code and the one fixed sentence, nothing of the wiki.
 * The web app's own Wiki tab never gets it. A reader of an older broker never sees it (it only reads wiki answers).
 */
export declare const WikiToolsOffSchema: z.ZodObject<{
    status: z.ZodLiteral<"off">;
    reason: z.ZodEnum<{
        regulated: "regulated";
        company_stays: "company_stays";
    }>;
    message: z.ZodLiteral<"Your company keeps team knowledge inside Rovara.">;
}, z.core.$strict>;
export type WikiToolsOff = z.infer<typeof WikiToolsOffSchema>;
/** At most this many proposals from one task (across its steps), and from one person's tools in one UTC day. */
export declare const KNOWLEDGE_PROPOSALS_PER_TASK_MAX = 3;
export declare const KNOWLEDGE_PROPOSALS_PER_PERSON_DAY_MAX = 10;
/** The kinds a proposal may be. Never `review_check`: a check that reviewers enforce is decided by the people who own reviews, not suggested by a tool. A fact is a claim about the code; the rest are advice. */
export declare const KNOWLEDGE_PROPOSAL_TYPES: readonly ["convention", "pitfall", "procedure", "preference", "fact"];
/**
 * One suggestion. `advice` is the one imperative sentence (the lesson's title, 80), `why` the reason (160), `when` where or when it applies (200; the lesson's body reads "When <when>: <advice>"). `paths` are up to 5 globs
 * the advice is about; `repo` (the tool's checkout remote, for the MCP tool only) narrows it to one of the project's repositories. No field exists for a tool, a grant, a command, a budget or an approval.
 */
export declare const KnowledgeProposalSchema: z.ZodObject<{
    advice: z.ZodString;
    why: z.ZodOptional<z.ZodString>;
    when: z.ZodOptional<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
    }>>;
    paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type KnowledgeProposal = z.infer<typeof KnowledgeProposalSchema>;
/** `POST /v1/dev/projects/{project}/knowledge/propose`, the MCP tool's request: the suggestion and, optionally, the checkout's remote. */
export declare const KnowledgeProposeBodySchema: z.ZodObject<{
    advice: z.ZodString;
    why: z.ZodOptional<z.ZodString>;
    when: z.ZodOptional<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
    }>>;
    paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
    repo: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type KnowledgeProposeBody = z.infer<typeof KnowledgeProposeBodySchema>;
/** Why a proposal was not taken, in fixed codes (the words are `KNOWLEDGE_PROPOSE_MESSAGES`). */
export declare const KNOWLEDGE_PROPOSE_REFUSALS: readonly ["not_valid", "asks_for_change", "has_command_or_link", "learning_off", "day_limit", "task_limit", "unavailable"];
export type KnowledgeProposeRefusal = (typeof KNOWLEDGE_PROPOSE_REFUSALS)[number];
export declare const KNOWLEDGE_PROPOSE_MESSAGES: Readonly<Record<KnowledgeProposeRefusal, string>>;
/** What a tool or an agent is told when a suggestion is kept: it does not say whether it was new, merged or held for a second sighting, and it promises nothing but a person's decision. */
export declare const KNOWLEDGE_PROPOSE_RECEIVED_MESSAGE = "Thank you. Your suggestion was sent to the team's weekly review. A person decides whether Rovara uses it.";
export declare const KnowledgeProposeResponseSchema: z.ZodObject<{
    status: z.ZodEnum<{
        off: "off";
        refused: "refused";
        received: "received";
    }>;
    reason: z.ZodOptional<z.ZodEnum<{
        unavailable: "unavailable";
        task_limit: "task_limit";
        learning_off: "learning_off";
        not_valid: "not_valid";
        asks_for_change: "asks_for_change";
        has_command_or_link: "has_command_or_link";
        day_limit: "day_limit";
    }>>;
    message: z.ZodString;
}, z.core.$strict>;
export type KnowledgeProposeResponse = z.infer<typeof KnowledgeProposeResponseSchema>;
export declare const KnowledgeProposeReaderSchema: z.ZodType<{
    status: "unknown" | "off" | "refused" | "received";
    message: string;
    reason?: "unknown" | "unavailable" | "task_limit" | "learning_off" | "not_valid" | "asks_for_change" | "has_command_or_link" | "day_limit" | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    status: "unknown" | "off" | "refused" | "received";
    message: string;
    reason?: "unknown" | "unavailable" | "task_limit" | "learning_off" | "not_valid" | "asks_for_change" | "has_command_or_link" | "day_limit" | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export type KnowledgeProposeRead = z.infer<typeof KnowledgeProposeReaderSchema>;
/** The progress-event field a worker carries its proposals in: `{ knowledgeProposals: [...] }`. Each proposal is checked again by the broker (it never trusts the worker's own count). */
export declare const KNOWLEDGE_PROPOSALS_FIELD = "knowledgeProposals";
export declare const KnowledgeProposalsReportSchema: z.ZodArray<z.ZodObject<{
    advice: z.ZodString;
    why: z.ZodOptional<z.ZodString>;
    when: z.ZodOptional<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
    }>>;
    paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>>;
/** The proposals in a worker progress payload, or undefined for anything else (a malformed report is dropped whole, never partly used). */
export declare function knowledgeProposalsOfProgress(payload: unknown): KnowledgeProposal[] | undefined;
