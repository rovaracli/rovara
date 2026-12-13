import { z } from "zod";
export declare const PLAN_SETUP_CHANGES_MAX = 8;
export declare const PLAN_SETUP_MOCKS_MAX = 4;
export declare const SETUP_CHANGE_KINDS: readonly ["mock", "command", "variable", "dependency"];
export type SetupChangeKind = (typeof SETUP_CHANGE_KINDS)[number];
/** The kinds a setup update carries into the project's setup; the others are shown to the admin and left to a person. */
export declare const SETUP_CHANGE_CARRIED_KINDS: readonly ["mock", "command"];
export declare const PlanSetupChangeItemSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"mock">;
    service: z.ZodString;
    variable: z.ZodString;
    spec: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"command">;
    area: z.ZodEnum<{
        setup: "setup";
        test: "test";
    }>;
    repo: z.ZodString;
    line: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"variable">;
    name: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"dependency">;
    service: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
export type PlanSetupChangeItem = z.infer<typeof PlanSetupChangeItemSchema>;
export type PlanMockItem = Extract<PlanSetupChangeItem, {
    kind: "mock";
}>;
export type PlanCommandItem = Extract<PlanSetupChangeItem, {
    kind: "command";
}>;
/** The list as a plan holds it: 1 to 8 items, each id once, at most 4 mocks and no variable mocked twice. */
export declare const PlanSetupChangesSchema: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"mock">;
    service: z.ZodString;
    variable: z.ZodString;
    spec: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"command">;
    area: z.ZodEnum<{
        setup: "setup";
        test: "test";
    }>;
    repo: z.ZodString;
    line: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"variable">;
    name: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"dependency">;
    service: z.ZodString;
    reason: z.ZodString;
    cite: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">>;
export type PlanSetupChanges = z.infer<typeof PlanSetupChangesSchema>;
/**
 * Whether the plan proposes any setup change (an absent or malformed list is none). A plan with a sign-up setup (`signUpSetup`: the test accounts and commands the signed-in checks run in the sandbox) counts too: approving it lets Rovara run
 * those commands, so it is raised one level and decided on the card, never in chat or skipped as small, exactly like a setup change.
 */
export declare const planHasSetupChanges: (plan: {
    setupChanges?: readonly unknown[] | undefined;
    signUpSetup?: unknown;
}) => boolean;
/** The digest of the proposed items: what an offer and a setup candidate are bound to. Key order and spacing never change it. */
export declare const setupChangesDigest: (items: readonly PlanSetupChangeItem[]) => string;
/**
 * One line per item, in fixed words around the planner's own short text (redacted, one line). The same lines are the plan card's section and the Markdown copy the agent, the reviewers and the pull request read.
 * No digest, no spec contents: the file name only.
 */
export declare function setupChangeLines(items: readonly PlanSetupChangeItem[]): string[];
/** The words under the section on the plan card (DEC 254z c): what approving the plan does and does not do. */
export declare const SETUP_CHANGE_CARD_WORDS = "Approving this plan lets this task test against these mocks. It does not change the project's setup. After the pull request merges, a maintainer is asked to update the setup.";
/** What the coding agent reads under the section in the plan's Markdown copy: it never writes a mock. */
export declare const SETUP_CHANGE_AGENT_WORDS = "Do not write, edit or add a mock or an OpenAPI description yourself: only the mocks listed here are used, and one the plan did not name makes the pull request high risk.";
/** The one sentence Slack and Linear carry for a plan with a setup change (no Approve in chat: it is decided on the card). */
export declare const SETUP_CHANGE_CHAT_SENTENCE = "This plan changes the test setup, so it is approved on Rovara.";
/** The chip on the plan card. */
export declare const SETUP_CHANGE_CHIP = "Changes the test setup";
/** The one line the pull request carries for a mock approved with the plan. */
export declare const setupMockPrLine: (service: string, approvedBy: string | undefined) => string;
