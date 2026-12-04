import { z } from "zod";
/** An object a client reads: unknown members pass through. */
export declare const loose: <T extends z.ZodRawShape>(shape: T) => z.ZodObject<{ -readonly [P in keyof T]: T[P]; }, z.core.$loose>;
/** A pointer to something a person can open (a step, a file, a command, a screenshot): what it is, which one, and the address when Code serves one. */
export declare const LinkWireSchema: z.ZodObject<{
    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
/** The `{ commit, at }` a result is for: the code it ran on and when. */
export declare const RanOnWireSchema: z.ZodObject<{
    commit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
/** The plan's check as the plan document and the checks read name it. `command` is Code's own shape and is not read by a client. */
export declare const CheckWireSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    command: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
}, z.core.$loose>;
/** A plan claim, nested at most three deep (`1`, `1.1`, `1.1.1`). `evidence` entries are told apart by `kind` (code, sketch, flow, schema, stateMachine, quote); a client reads the kinds it knows. */
export declare const ClaimWireSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
    children: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        children: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
/** One decision of the plan: a question, two to four options, and Rovara's pick. */
export declare const PlanDecisionWireSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    claimId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    question: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        consequence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
/** The plan document, whole, as `GET .../plan` and the spec read serve it. Model text: a client shows it as text. */
export declare const PlanDocumentWireSchema: z.ZodObject<{
    schemaVersion: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    why: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        author: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    claims: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        children: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            children: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>>>;
    notChanging: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
    risks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
    decisions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        claimId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        question: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            consequence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    workBreakdown: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
    checks: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        proposed: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            command: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
        }, z.core.$loose>>>>;
        noneReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        proposalNote: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        proves: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>>;
        alsoRun: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            command: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
        }, z.core.$loose>>>>;
        expectOnBase: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodString>>>;
    }, z.core.$loose>>>;
    e2e: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
    noChangeNeeded: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
    scenarioProves: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>>;
    setupChanges: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
}, z.core.$loose>;
