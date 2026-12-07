import { z } from "zod";
import type { DecisionRisk } from "./decision-cards.js";
import type { TaskLogSurface } from "./task-log.js";
/** One plain line: no control or format characters. */
export declare const AskLine: (max: number) => z.ZodString;
/** What a question's option is: its id (used once per question), its label, and what happens next if it is picked. */
export declare const AskOptionSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    consequence: z.ZodString;
}, z.core.$strict>;
export type AskOption = z.infer<typeof AskOptionSchema>;
/** The ids an ask's options get, in the order given: Code assigns them to every question asked from now on (a model's own are replaced where the question is read, `readDesignResolve`). */
export declare const ASK_OPTION_IDS: readonly ["a", "b", "c", "d"];
/**
 * An option id as the one answer path takes it in a request body: the stored option's own id shape (`AskOptionSchema.id`), not only `ASK_OPTION_IDS`. Read-compat: a design round stored before Code assigned
 * the ids keeps the ids its card showed, and a task waiting on it must still be answerable. The answered question's stored options decide which id is right; this only bounds the shape.
 */
export declare const AskOptionIdSchema: z.ZodString;
/** What an ask is about. The kind decides the default rule (below) and the icon, never the layout. */
export declare const ASK_KINDS: readonly ["clarify", "plan", "choice", "risk", "spend", "setup", "merge", "delete"];
export type AskKind = (typeof ASK_KINDS)[number];
/** Kinds that never get a default: a person always decides them (owner decision: never merges, risks, money or deleting). */
export declare const ASK_NO_DEFAULT_KINDS: readonly AskKind[];
/** Who may answer. Since owner decision G1206-256 every ask is the task owner's (or a People co-owner's); `task_owner_or_admins` stays only so an ask stored with it still reads, and grants an administrator nothing. */
export declare const ASK_WHO: readonly ["task_owner", "task_owner_or_admins"];
export declare const AskWhoSchema: z.ZodEnum<{
    task_owner: "task_owner";
    task_owner_or_admins: "task_owner_or_admins";
}>;
export type AskWho = z.infer<typeof AskWhoSchema>;
/**
 * The DEFAULT-AFTER rule is a contract only in this slice: nothing reads `defaultAfter` to pick for a person (no executor, no sweep), and a policy carries no reversibility flag yet. It is allowed only for a
 * low-risk ask (`askPolicyProblems`, enforced when a policy is read), and the later slice that adds the executor adds the "easy to undo" fact it must also check. Until then every ask waits for a person.
 */
/** The least wait before a default may apply, in hours, and the most. */
export declare const ASK_DEFAULT_MIN_HOURS = 4;
export declare const ASK_DEFAULT_MAX_HOURS = 72;
/** What Rovara does if nobody answers: pick this option, after this many hours. The option must be one the person could undo. */
export declare const AskDefaultSchema: z.ZodObject<{
    optionId: z.ZodString;
    afterHours: z.ZodNumber;
}, z.core.$strict>;
export type AskDefault = z.infer<typeof AskDefaultSchema>;
/** The risk classes of a decision card (`DECISION_RISKS`). */
export declare const ASK_RISKS: readonly ["low", "medium", "high"];
/** Where an answer came from: the task log's surfaces (`TASK_LOG_SURFACES`), so one list serves the log, the audit and every renderer. */
export declare const ASK_SURFACES: readonly ["web", "slack", "linear", "jira", "github", "cli", "mcp"];
export declare const AskSurfaceSchema: z.ZodEnum<{
    slack: "slack";
    github: "github";
    jira: "jira";
    linear: "linear";
    mcp: "mcp";
    web: "web";
    cli: "cli";
}>;
export type AskSurface = TaskLogSurface;
/**
 * The policy of an ask: what it is about, how risky it is, who may answer and what happens if nobody does. Code works it out from the facts it has (for a design question: the review's reasons), never from a model's words,
 * and a flow that stores a question keeps only what it cannot work out again. A policy without `who` is the task owner's; without `risk` it is low; without `defaultAfter` it waits for a person.
 */
export declare const AskPolicySchema: z.ZodObject<{
    kind: z.ZodEnum<{
        setup: "setup";
        delete: "delete";
        plan: "plan";
        merge: "merge";
        spend: "spend";
        risk: "risk";
        clarify: "clarify";
        choice: "choice";
    }>;
    risk: z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>;
    who: z.ZodEnum<{
        task_owner: "task_owner";
        task_owner_or_admins: "task_owner_or_admins";
    }>;
    defaultAfter: z.ZodOptional<z.ZodObject<{
        optionId: z.ZodString;
        afterHours: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AskPolicy = z.infer<typeof AskPolicySchema>;
/** The problems of an ask card's options, in plain words (empty: well formed). */
export declare function askCardProblems(card: {
    options: ReadonlyArray<{
        id: string;
    }>;
    recommended: string;
}): string[];
/** The problems of an ask's policy against its options: a default is one of the options, only for a low-risk ask, never for a merge, a risk, money or a deletion. */
export declare function askPolicyProblems(policy: Pick<AskPolicy, "kind" | "risk" | "defaultAfter">, optionIds: readonly string[]): string[];
/** The check schemas that hold an ask card's options use: adds each problem of `askCardProblems` as an issue. */
export declare function addAskIssues(card: Parameters<typeof askCardProblems>[0], context: z.RefinementCtx): void;
/** What Code knows about the person answering, as the broker judged it (never from the request). */
export interface AskAnswererFacts {
    taskOwner: boolean;
    projectAdmin: boolean;
}
/** Whether this person may answer an ask: only the people on the task, its owner or a People co-owner, whatever rule the ask was stored with (owner decision G1206-256). */
export declare function askMayAnswer(_who: AskWho | undefined, facts: AskAnswererFacts): boolean;
export declare const askWhoOfRisk: (risk: DecisionRisk) => AskWho;
/** The audit fact an answer leaves, the same on every surface: which ask, what was picked, who, where, when. It carries no words of the answer (those are in the answer itself). */
export type AskAuditFact = {
    askId: string;
    family: string;
    optionIds: string[];
    by: string;
    surface: AskSurface;
    at: string;
    answeredByRule: "task_owner" | "admin";
};
export declare function askAuditFact(input: {
    askId: string;
    family: string;
    answers: ReadonlyArray<{
        optionId?: string | undefined;
    }>;
    by: string;
    surface: AskSurface;
    at: string;
    facts: AskAnswererFacts;
}): AskAuditFact;
