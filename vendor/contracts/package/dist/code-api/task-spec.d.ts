import { z } from "zod";
/** One layer of the spec. `layer` is what_and_why, approach or steps (a Quick task has `steps` alone); `document` is the stored document it reads (requirements, design or plan). `state`: not_written, waiting (at the gate), approved, changes_requested, superseded; read it as a string. */
export declare const SpecLayerWireSchema: z.ZodObject<{
    layer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    document: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    version: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    versions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodNumber>>>;
    sha256: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    approved: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    current: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    commentCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    resolvedCommentCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    content: z.ZodOptional<z.ZodNullable<z.ZodObject<{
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
        design: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            approach: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            changes: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                area: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                change: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                why: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            interfaces: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                what: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                change: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            alternatives: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                option: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            risks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                risk: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                mitigation: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            covers: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                requirementId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                how: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
/** A decision of the plan with where it stands. `status`: proposed, agreed, changed_by_reviewer or needs_you; `answer` is the option id the approval holds, when one does. */
export declare const SpecDecisionWireSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    claimId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    question: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        consequence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    layer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    answer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
export declare const TaskSpecReadSchema: z.ZodObject<{
    spec: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        taskId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        path: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        layers: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            layer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            document: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            version: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            versions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodNumber>>>;
            sha256: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            approved: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            current: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            commentCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            resolvedCommentCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            content: z.ZodOptional<z.ZodNullable<z.ZodObject<{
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
                design: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                    approach: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    changes: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        area: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        change: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        why: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    }, z.core.$loose>>>>;
                    interfaces: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        what: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        change: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    }, z.core.$loose>>>>;
                    alternatives: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        option: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    }, z.core.$loose>>>>;
                    risks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        risk: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        mitigation: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    }, z.core.$loose>>>>;
                    covers: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        requirementId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        how: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    }, z.core.$loose>>>>;
                }, z.core.$loose>>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>>;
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
            layer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            answer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        waitingDocumentDigest: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        biggerThanQuick: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            reasons: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskSpecRead = z.infer<typeof TaskSpecReadSchema>;
export declare const TASK_SPEC_EXAMPLE: {
    readonly spec: {
        readonly taskId: "11111111-1111-4111-8111-111111111111";
        readonly path: "full";
        readonly layers: readonly [{
            readonly layer: "what_and_why";
            readonly document: "requirements";
            readonly state: "approved";
            readonly version: 1;
            readonly versions: readonly [1];
            readonly sha256: string;
            readonly approved: true;
            readonly current: true;
            readonly commentCount: 0;
            readonly resolvedCommentCount: 0;
        }, {
            readonly layer: "approach";
            readonly document: "design";
            readonly state: "waiting";
            readonly version: 2;
            readonly versions: readonly [1, 2];
            readonly sha256: string;
            readonly approved: false;
            readonly current: true;
            readonly commentCount: 2;
            readonly resolvedCommentCount: 1;
        }, {
            readonly layer: "steps";
            readonly document: "plan";
            readonly state: "not_written";
        }];
        readonly decisions: readonly [{
            readonly id: "d1";
            readonly claimId: "1";
            readonly question: "Where does it live?";
            readonly options: readonly [{
                readonly id: "root";
                readonly label: "At /health";
                readonly consequence: "One path";
            }, {
                readonly id: "api";
                readonly label: "At /api/health";
                readonly consequence: "Behind the API prefix";
            }];
            readonly recommended: "root";
            readonly layer: "approach";
            readonly status: "proposed";
        }];
        readonly waitingDocumentDigest: string;
    };
};
