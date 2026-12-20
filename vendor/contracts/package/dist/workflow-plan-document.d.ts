import { z } from "zod";
import { NO_CHECK_KINDS } from "./plan-no-check-kinds.js";
import { type WorkflowCheck } from "./task-workflow.js";
import { type WorkflowCheckProposal } from "./task-workflow-node.js";
import { type TaskGraphV1 } from "./workflow-dependencies-node.js";
import { type E2EApplicationPlanIntent } from "./e2e-application.js";
import type { E2EFeaturePlanIntent } from "./e2e-node.js";
import { type NoChangeNeeded } from "./rovara-code.js";
import { type PlanSetupChanges } from "./plan-setup-changes.js";
import { type ExpectedTestChange } from "./test-changes.js";
import { type PageCheck } from "./page-checks.js";
import { type PageMeasureCheck } from "./page-measures.js";
import { type PromptCheck, type PromptRunner } from "./prompt-checks.js";
import { type SignedInCheck, type SignedInMeasureCheck } from "./signed-in-plan.js";
import { type SignUpSetup } from "./signed-in-sign-up-setup.js";
import { type PlanDesign } from "./plan-design.js";
import { type RequirementKind } from "./requirement-kind.js";
/** The info string of the fenced block that holds a plan document. */
export declare const PLAN_DOCUMENT_INFO_STRING = "agentx-plan";
export declare const PLAN_CLAIMS_MAX = 50;
export declare const PLAN_DECISIONS_MAX = 20;
/** Matches `WorkflowArtifact.type`. */
export type PlanDocumentKind = "requirements" | "design" | "plan";
/** The plan's e2e intent: the v1 portable intent or the v2 application intent, told apart only by their explicit `schemaVersion`. */
export type WorkflowFeatureE2EIntent = E2EFeaturePlanIntent | E2EApplicationPlanIntent;
export type PlanEvidenceInput = {
    kind: "code";
    path: string;
    startLine: number;
    endLine: number;
    anchor?: string;
    note?: string;
} | {
    kind: "sketch";
    language: string;
    code: string;
    note?: string;
} | {
    kind: "flow";
    participants: string[];
    steps: Array<{
        from: string;
        to: string;
        label: string;
    }>;
} | {
    kind: "schema";
    entities: Array<{
        name: string;
        fields: Array<{
            name: string;
            type: string;
            note?: string;
        }>;
    }>;
    relations: Array<{
        from: string;
        to: string;
        label: string;
    }>;
} | {
    kind: "stateMachine";
    states: string[];
    initial?: string;
    transitions: Array<{
        from: string;
        to: string;
        label: string;
    }>;
} | {
    kind: "quote";
    text: string;
    author: string;
};
/**
 * One requirement. `kind` and `kindReason` (coding plans, Batch B2): the planner's tag of what kind of requirement it is (`requirement-kind.ts`) and why, in one short line. The proof table reads the tag to pick the row's rule (it never lowers a
 * rule's bar); the plan check validates it against the requirement's linked checks. Absent: a plan written before this member, or one that did not tag the row; the proof table reads the row's words as before.
 */
export interface PlanClaim {
    id: string;
    text: string;
    kind?: RequirementKind | undefined;
    kindReason?: string | undefined;
    evidence?: PlanEvidenceInput[];
    children?: PlanClaim[];
}
export interface PlanDecision {
    id: string;
    claimId: string;
    question: string;
    options: Array<{
        id: string;
        label: string;
        consequence: string;
    }>;
    recommended: string;
}
export interface PlanDocument {
    schemaVersion: 1;
    title: string;
    why: Array<{
        text: string;
        author: string;
    }>;
    claims: PlanClaim[];
    notChanging: string[];
    /**
     * Coding plans only. The files this plan changes, by workspace path, as the planner names them (up to 50). The approval card lists and counts exactly these and the risk tier reads them. Absent (a plan written before
     * this member, or one that did not name them): the readers work the files out from the claims and work items (`planChangedFiles`).
     */
    filesChanged?: string[] | undefined;
    risks: string[];
    decisions: PlanDecision[];
    /** Optional strict ordered work breakdown for coding plans only. */
    workBreakdown?: TaskGraphV1 | undefined;
    /** Coding plans only. The validated checks the owner's approval covers, and the claims each proves. */
    checks?: {
        proposed: WorkflowCheck[];
        noneReason?: string | undefined;
        proposalNote?: string | undefined;
        proves: Record<string, string[]>;
        /** Rovara Code version 2: the project's own checks, which always run. The Checks section lists them beside the proposed ones, so a check the plan didn't need to propose is not missing from it. */
        alsoRun?: WorkflowCheck[] | undefined;
        /** What the planner predicted each proposed check does on the unchanged code; a check with no prediction is not listed. */
        expectOnBase?: Record<string, "pass" | "fail">;
    };
    /** Untrusted feature E2E intent, approved only as part of the canonical workflow artifact. */
    e2e?: WorkflowFeatureE2EIntent | undefined;
    /** Rovara Code version 2: the request needs no code change. The answer is a model's words (plain text, bounded); the owner closes the task as answered or asks for the change anyway. */
    noChangeNeeded?: NoChangeNeeded | undefined;
    /** Coding plans only. The claims (or `nc<N>` Not changing entries) each E2E scenario proves; kept outside `e2e` so the E2E intent digest does not move. */
    scenarioProves?: Record<string, string[]> | undefined;
    /** Coding plans only (L4-SC, DEC 254z c). The setup changes the task makes (a mock, a command, a variable name, a dependency), proposed by the planner and approved with the plan. Absent: the task changes no setup. */
    setupChanges?: PlanSetupChanges | undefined;
    /** Coding plans only. What the request asked for that this plan does not do, each as "<what was asked>: <why not>". Shown on the plan card as "Not in this plan". Absent: the plan covers every ask. */
    notInPlan?: string[] | undefined;
    /** Coding plans only. The existing tests this change must change, each as { test (a path or an id as the test report names it), change (update, remove or skip), reason }. Shown to the person in the plan and checked after Build (core/proof/test-change-check.ts). Absent: the plan expects no existing test to change (and a plan written before this member has none). */
    expectedTestChanges?: ExpectedTestChange[] | undefined;
    /**
     * Coding plans only. For each top-level claim a check proves, the plain sentence the approval card shows under "How we'll prove it": what the check does, in the planner's words, at most `PROOF_IN_WORDS_MAX_CHARS` characters
     * (for example "shows the orders page to an admin and finds the button"). Keyed by the claim's ID. A claim with no check has an entry in `noCheck` instead; the plan check asks for one or the other.
     */
    proofInWords?: Record<string, string> | undefined;
    /**
     * Coding plans only (per-test proof, owner 2026-12-13). For each claim a test check proves, the test or tests that prove THAT claim: a test file, a test name or `file::name`. Keyed by the claim's ID. A claim with links is proven only by
     * its own tests (the ones the check's per-test report names): a test of another claim, or an extra new test that passes on both sides, never decides it. A claim with none is read from the whole check, and says it was matched by the reviewer.
     */
    provesTests?: Record<string, string[]> | undefined;
    /** Coding plans only. For each top-level claim that no check can prove, an explicit "no check" with its reason; `appearance` says it is about how something looks (before and after pictures are for a person to judge). Keyed by the claim's ID. */
    noCheck?: Record<string, PlanNoCheck> | undefined;
    /**
     * Coding plans only (rung 2 of the zero-setup browser proof). Assertions about pages of the running app that need no sign-in, each linked to the requirement ids it proves. Data, never code: a role and a name, or a text, and one of
     * `visible`, `hidden`, `text`. Approved with the plan and frozen with its digest, so the coder cannot edit one; the executor evaluates them on the base code and on the change (page-checks.ts). Absent: the plan asks for no page check.
     */
    pageChecks?: PageCheck[] | undefined;
    /**
     * Coding plans only (BV3, typed browser assertions: `page-measures.ts`). Checks that MEASURE a page of the running app that needs no sign-in: a resolved style, where an element sits, whether the page fits a screen size, a state, what the
     * accessibility tree says; at a named screen size, with typed steps before the reads. Data, never code. Approved with the plan and frozen with its digest. Asked only of a planner whose install runs them; absent: none.
     */
    pageMeasures?: PageMeasureCheck[] | undefined;
    /** Rung 3: signed-in page checks, each as a role (see `signed-in-plan.ts`); run on the base code and on the change as that role, and proven only by the signed-in rule. */
    signedInChecks?: SignedInCheck[] | undefined;
    /**
     * Coding plans only (BVW2, wiring item 7): signed-in MEASURE checks (`signed-in-plan.ts`, ids `sm1`...): a measure check read as one test role, with typed steps after the sign-in. Proven only by the signed-in measure rule
     * (`signedInMeasureProofOf`: the role contrast on the same route after the same steps, the canary and the independent review). Asked only of a planner whose install runs them (`SIGNED_IN_MEASURES_FEATURE`); absent: none.
     */
    signedInMeasures?: SignedInMeasureCheck[] | undefined;
    /** Path b (SIGNEDIN-SIGNUP): how each test account of the signed-in checks is made, for an app whose sign-in is its own sign-up form (see `signed-in-sign-up-setup.ts`). Approved with the plan and frozen with its digest. Absent: the plan has none. */
    signUpSetup?: SignUpSetup | undefined;
    /**
     * Coding plans only. AI behaviour checks (PROMPT-CHECKS-DESIGN-1213): a few inputs for the app's AI feature and the rules an answer must pass, each tied to the requirements it speaks to. Data, never code: Rovara runs the customer's own code on the
     * base commit and on the change, takes the answers at the model helper and judges them. Shown on the plan card, approved with the plan and frozen with its digest (prompt-checks.ts). Absent: the plan asks for no AI behaviour check.
     */
    promptChecks?: PromptCheck[] | undefined;
    /** With `promptChecks`: the one command that makes the app answer one input (prompt-checks.ts). */
    promptRunner?: PromptRunner | undefined;
    /** Designs only (G1204-186). The design itself: the approach, the changes with their reasons, the interfaces and data that change, the alternatives, the risks with what limits them, and the requirements covered. Absent: a design written before this member (its claims are all it has). */
    design?: PlanDesign | undefined;
}
/** The most characters a proof sentence (`proofInWords`) holds: it must fit one line of the approval card. */
export declare const PROOF_IN_WORDS_MAX_CHARS = 90;
/** The most characters a "no check" reason holds. */
export declare const NO_CHECK_REASON_MAX_CHARS = 120;
export { NO_CHECK_KINDS };
export interface PlanNoCheck {
    kind: (typeof NO_CHECK_KINDS)[number];
    reason: string;
}
/** The most "Not in this plan" entries a plan lists (the one-screen plan shows all of them). */
export declare const PLAN_NOT_IN_PLAN_MAX = 5;
/**
 * A planner that quotes the lines it cites (a range ends in blank lines, or the file's last lines are the place to append to) sends an anchor with line breaks. The anchor is the FIRST cited line, so the first line
 * that has text is what was meant: it is kept, and the citation check still has to find that exact line in the file, so nothing a wrong anchor would catch goes unchecked. An anchor with no line break is kept as written,
 * and one that is only line breaks and spaces becomes empty, which the schema refuses. Control characters other than line breaks are still refused.
 */
export declare function singleLineAnchor(value: string): string;
/**
 * A planner that read a file through the file tools saw it as `/mnt/workspace/repo/<name>/README.md` and cites it that way, though a citation names the file relative to the workspace (`repo/<name>/README.md`).
 * The workspace's own folder is dropped from the front, which names the same file; any other absolute path, and any path that leaves the workspace, is still refused by the relative-path rule.
 */
export declare function workspaceRelativePath(value: string): string;
/** A coding plan's stored `checks` member; the broker also keeps the last readable one beside a revision (`PlanSelfCheckState.lastReadable`). */
export declare const StoredChecksSchema: z.ZodObject<{
    proposed: z.ZodArray<z.ZodObject<{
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
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
    }, z.core.$strict>>;
    noneReason: z.ZodOptional<z.ZodString>;
    proposalNote: z.ZodOptional<z.ZodString>;
    proves: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
    alsoRun: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
    }, z.core.$strict>>>;
    expectOnBase: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<{
        pass: "pass";
        fail: "fail";
    }>>>;
}, z.core.$strict>;
/** The most files a plan names in `filesChanged`. */
export declare const PLAN_FILES_CHANGED_MAX = 50;
/** The stored, canonical form of a plan document: `checks`, when present, is the validated shape. */
/** What AgentX stores in a plan's first "why" entry: the owner's own request, which may be longer than a planner's entry. */
export declare const PLAN_WHY_REQUEST_MAX_CHARS = 4000;
export declare const PlanDocumentSchema: z.ZodType<PlanDocument>;
/** The code a plan cites, fetched from GitHub at the base commit; `index` is the item's place in that claim's `evidence`. */
export interface PlanEvidenceBundle {
    schemaVersion: 1;
    excerpts: Array<{
        claimId: string;
        index: number;
        path: string;
        startLine: number;
        endLine: number;
        status: "ok" | "not_found" | "unavailable" | "skipped";
        commit?: string;
        lines?: string[];
        cut?: boolean;
    }>;
}
export declare const PlanEvidenceBundleSchema: z.ZodType<PlanEvidenceBundle>;
export type PlanParseResult = {
    ok: true;
    plan: PlanDocument;
    proposal?: WorkflowCheckProposal;
    checksCutFrom?: number;
} | {
    ok: false;
    errors: string[];
};
export declare function planClaimIds(plan: PlanDocument): string[];
/** IDs of claims that an earlier version had and the latest earlier version dropped: they must not come back. `earlier` is in creation order. */
export declare function retiredClaimIds(earlier: PlanDocument[]): Set<string>;
/** The bytes that are hashed and stored: keys in alphabetical order at every level, no whitespace. */
export declare function canonicalPlanJson(plan: PlanDocument): string;
/** The opening line of a plan's fence, written out for a planner that used another label. */
export declare const PLAN_DOCUMENT_OPENING_FENCE = "```agentx-plan";
/** What the plan reader is told besides the answer. */
export interface PlanReadInput {
    kind: PlanDocumentKind;
    /** `listRequired` (Rovara Code version 2): the plan's Checks section also lists the project's required checks, which always run. */
    checks?: {
        repositoryPaths: string[];
        required: WorkflowCheck[];
        optionalCount?: number;
        listRequired?: boolean;
    };
    retiredClaimIds?: ReadonlySet<string>;
    /** The task's repositories, for a reader that does not read the checks itself (`checks` absent): each proposed check's folder must be one of them, or inside one. */
    repositoryPaths?: readonly string[];
}
/**
 * The content of the answer's plan block: the last `agentx-plan` fence; null when it is not closed; undefined when there is none. With no `agentx-plan` fence at all, the last fence labelled `json`
 * (or not labelled) whose content is a valid plan document stands in for it, so a plan written under the wrong label is read. That fallback never takes invalid JSON, a snippet or an example that is not a plan.
 * One reading for every place that reads the plan block (the reader, the checks count, the CI checks and the corrected ranges).
 */
export declare function lastPlanBlock(answer: string): string | null | undefined;
/** The answer with the plan block `lastPlanBlock` reads replaced by `content`; unchanged when there is none. */
export declare function replaceLastPlanBlock(answer: string, content: string): string;
/**
 * Reads the planner's answer: prose around the plan block (the last `agentx-plan` fence, or a valid plan in a `json` fence when there is none) is ignored, and the JSON inside must be a plan
 * document. Every problem found is reported (at most 20, in plain English) so the planner can fix them in one go.
 *
 * A coding plan's `checks` member is read only when `input.checks` is given (the proposed-checks way, all or nothing:
 * unreadable checks leave a note and do not fail the plan); without it the member is only checked to be an object and
 * left out of the result. On a requirements or design document a `checks` member is always an error.
 */
export declare function parsePlanDocument(answer: string, input: PlanReadInput): PlanParseResult;
/** Reads a stored plan document back (the JSON `canonicalPlanJson` wrote); undefined when it is not a valid plan document. */
export declare function readCanonicalPlan(json: string): PlanDocument | undefined;
export declare function planClaimCount(plan: PlanDocument): number;
export declare const PLAN_MISSING_CHANGE = "The plan must say what changes.";
export declare const PLAN_MISSING_FILES = "The plan must say which files change.";
export declare const PLAN_MISSING_TESTS = "The plan must say how the change will be tested.";
/**
 * What a version 2 coding plan's prompt adds, and the marker the worker looks for to hold the planner's answer to the same rule (the worker asks once more when a part is
 * missing; the broker blocks the plan when it still is). Requirements and design documents are not coding plans and are not asked for it.
 */
export declare const PLAN_PARTS_SENTENCE = "A coding plan must name three things: what changes (the claims), which files change (cite each existing file in a `code` item, or name each file, such as src/charge.ts, in a claim), and how the change will be tested (a claim that names a test, or a proposed check).";
/** Whether a planner's prompt asks for the three parts of a version 2 coding plan. */
export declare const asksForPlanParts: (prompt: string) => boolean;
/**
 * The parts of a coding plan that are missing, in the words to ask for them: the change (at least one claim), the files (a `code` item on some claim, or a file named in a claim's words:
 * a sketch alone names none) and how it will be tested (a claim that names a test and doesn't say there is none, or a proposed check). `checksProposed` says the planner's answer proposes
 * a check (`planAnswerProposesChecks`); callers use `planAnswerMissingParts`, so the worker and the broker read a plan the same way. Empty for a plan that has all three.
 */
export declare function planMissingParts(plan: PlanDocument, extra?: {
    checksProposed?: boolean;
}): string[];
/**
 * The one reading of a planner's answer that the worker (to decide whether to ask once more) and the broker (to decide whether to block the plan) both use, so a plan the worker let
 * through is never blocked. A proposed check is counted from the answer as written, not as the broker later validates it.
 */
export declare function planAnswerMissingParts(answer: string, plan: PlanDocument): string[];
/**
 * Whether a planner's answer proposes at least one check in its `checks` member, read without validating them. The worker reads a plan without the checks input (it does not
 * know the repositories' check rules), so both it and the broker count a check from the answer as written (`planAnswerMissingParts`).
 */
export declare function planAnswerProposesChecks(answer: string): boolean;
/** A check read from a repository's CI configuration, in the form a plan proposes it. */
export interface CiCheckInput {
    label: string;
    cwd: string;
    executable: string;
    args: readonly string[];
    timeoutSeconds?: number;
}
/**
 * A planner's answer with the checks the repository's CI requires added to its `checks` member (Rovara Code version 2). The planner's own checks come first and keep their labels and claims;
 * a CI check that runs the same command in the same folder is not repeated, one the rules for a proposed check would refuse is left out (a refused check would make every check unreadable),
 * and the member never holds more than the most a plan may propose. An answer with nothing to add, or one that can't be read, is returned exactly as it was.
 */
export declare function withCiChecks(answer: string, ci: readonly CiCheckInput[]): string;
/**
 * How a planner credits a page comment in a quote's author. It writes the comment's ref in the words "comment c1"; when
 * the plan is stored AgentX swaps that for `comment:<comment ID>`, which stays true in every later version (a ref only
 * means something in the step that gave it). Neither form is ever shown to a person.
 */
export declare const COMMENT_AUTHOR_PREFIX = "comment:";
/** The ref ("c1") a quote's author names in the words "comment c1": "owner (comment c1)", "comment c1". Undefined without the word "comment". */
export declare function commentRefInAuthor(author: string): string | undefined;
/** The comment ID a stored quote's author names (`comment:<ID>`). */
export declare function commentIdInAuthor(author: string): string | undefined;
/** What AgentX writes in a quote's author for a comment reference it cannot place (one its step never gave the planner). */
export declare const UNPLACED_COMMENT_AUTHOR = "a comment";
/** Whether a quote's author credits a page comment, in either form or as one that could not be placed. */
export declare const creditsPageComment: (author: string) => boolean;
/** A quote's author as plain words for a Markdown copy: a page comment is "a comment", never its ref or ID. */
export declare const plainQuoteAuthor: (author: string) => string;
/**
 * A proposed check's command as the Markdown copy shows it. A built-in file check (AgentX wrote its `sh -c` script) reads as
 * what it does, never as the script; any other command shows its program and arguments and the folder it runs in.
 */
export declare function plainCheckCommand(command: {
    cwd: string;
    executable: string;
    args: readonly string[];
}): string;
/** The words that describe a flow, schema or state machine: the Markdown copy's evidence line, and the text next to its diagram. */
export declare function planDiagramText(evidence: Extract<PlanEvidenceInput, {
    kind: "flow" | "schema" | "stateMachine";
}>): string;
/**
 * What the owner decided on the task page: an answer for any decision (a decision left out uses AgentX's recommended
 * answer), and the comments they sent along, oldest first. `author` and `on` are short labels ("Priya (owner)",
 * "claim 2.1"); every field is untrusted text.
 */
export interface PlanOwnerAnswers {
    chosen: Array<{
        decisionId: string;
        optionId: string;
    }>;
    comments: Array<{
        author: string;
        on: string;
        text: string;
    }>;
}
/**
 * The Markdown copy of a plan document: what the coding worker, the reviewers and the pull request critic read. It is
 * derived from the structured form, never stored on its own. All text is redacted and kept to one line per field. The
 * Decisions section is left out when the plan has no decisions, and Checks when it has nothing to say about checks.
 */
export declare function planDocumentMarkdown(plan: PlanDocument, input: {
    kind: PlanDocumentKind;
    version: number;
    sha256: string;
    /**
     * "recommended": the owner approved with AgentX's recommended answers (a Slack or MCP approval). The owner's answers
     * and included comments add "Owner chose" lines under the claims and a quoted comments section.
     */
    answers?: "recommended" | PlanOwnerAnswers;
}): string;
/** The plan's "Expected test changes" section (the existing tests this change must change, and why), or nothing when the plan expects none. */
export declare const expectedTestChangeLines: (plan: PlanDocument) => string[];
/** The plan's "Browser checks" section (rung 2): each page, what it must show and the requirements it proves, or nothing when the plan has none. The coder reads it; it cannot change it (it is frozen with the plan's digest). */
export declare const pageCheckLines: (plan: PlanDocument) => string[];
/** The plan's "Browser measurements" section (BV3): each measure check's page, screen size, steps and what it measures, in fixed words. The coder reads it; it cannot change it (frozen with the plan's digest). Nothing when the plan has none. */
export declare const pageMeasureLines: (plan: PlanDocument) => string[];
/** The plan's "Signed-in browser checks" section (rung 3): each page as the role that opens it, what it must show and the requirements it proves, or nothing. Frozen with the plan's digest like the page checks. */
export declare const signedInCheckLines: (plan: PlanDocument) => string[];
/** BVW2: the plan's "Signed-in browser measurements" section: each signed-in measure check as its role, in the measure checks' fixed words. Frozen with the plan's digest. Nothing when the plan has none. */
export declare const signedInMeasureLines: (plan: PlanDocument) => string[];
/** The plan's "Sign-up setup" section (path b): how each test account is made, in the setup's own fixed words, then what approving it does. Frozen with the plan's digest. Nothing when the plan has none. */
export declare const signUpSetupSectionLines: (plan: PlanDocument) => string[];
/** The plan's "AI behaviour checks" section: each input, whether it proves a requirement or guards behaviour, and its rules; or nothing. The coder reads it (and writes the runner and the golden file it names); it cannot change it. */
export declare const promptCheckLines: (plan: PlanDocument) => string[];
/** The text of the top-level claims in ranked order, one line each, for Slack cards and prompts. */
export declare function planSummaryLines(plan: PlanDocument, max?: number): string[];
/** What changed between two versions of a plan: claim and decision IDs, in document order. */
export interface PlanDiff {
    added: string[];
    removed: string[];
    changed: string[];
    decisionsAdded: string[];
    decisionsRemoved: string[];
    decisionsChanged: string[];
}
/** Compares two versions of a plan by ID. A claim is "changed" when its text or evidence differs; its children are compared as claims of their own. */
export declare function diffPlanDocuments(previous: PlanDocument, next: PlanDocument): PlanDiff;
