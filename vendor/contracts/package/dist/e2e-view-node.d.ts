import { z } from "zod";
import { E2ESharedViewSchema } from "./e2e-view.js";
export type E2ESharedView = z.infer<typeof E2ESharedViewSchema>;
/** The kinds of approved assertion a row can say it failed on. */
export declare const E2E_DISPLAY_ASSERTION_KINDS: readonly ["text", "visible", "csv", "http-status", "json", "state", "file"];
/** A kept screenshot is at most this large (the executor's own bound), so a row can never point at a bigger object. */
export declare const E2E_DISPLAY_SCREENSHOT_MAX_BYTES = 524288;
/**
 * How long a stored screenshot lives (M1.3 Task 3.7b, owner decision D4: 30 days). The artifact bucket expires the object that carries this tag; S3 lifecycle filters match the
 * start of a key, and a screenshot's key starts like every other private object's, so the tag is what tells it apart. The broker puts the tag on a screenshot and on nothing else.
 */
export declare const E2E_ARTIFACT_RETENTION_DAYS = 30;
export declare const E2E_ARTIFACT_RETENTION_TAG_KEY = "rovara-retention";
export declare const E2E_ARTIFACT_RETENTION_TAG_VALUE = "e2e-screenshot";
/** The `x-amz-tagging` form of the tag. */
export declare const E2E_ARTIFACT_RETENTION_TAG = "rovara-retention=e2e-screenshot";
/** How an AI-navigated step ended, as the executor's ledger recorded it. */
export declare const E2E_DISPLAY_AGENT_STOPS: readonly ["concluded", "cut-short", "failed"];
/** What the model did to an element (the ledger's tool): the badge picks its verb from it. Absent in a block written before the kinds were recorded. */
export declare const E2E_DISPLAY_AGENT_ACTIONS: readonly ["tap", "type", "press", "select", "scroll", "navigate"];
/**
 * Display schema v3 (M1.4 Task 4.4b): what the AI did in an AI-navigated scenario, derived by the broker from the verified action ledger and from nothing the worker says about
 * itself. It holds the approved goal, the role and name of the page elements the model acted on (never a typed value, a key, an option label or anything the model wrote), how
 * each step ended, the number of model calls and the route that served them. `decidedBy` names the kinds of approved assertion that decided the row, so the page can say which check did.
 */
export declare const E2EDisplayAgentNavigationSchema: z.ZodObject<{
    steps: z.ZodArray<z.ZodObject<{
        goal: z.ZodString;
        actedOn: z.ZodArray<z.ZodObject<{
            role: z.ZodString;
            name: z.ZodString;
            did: z.ZodOptional<z.ZodEnum<{
                type: "type";
                tap: "tap";
                press: "press";
                select: "select";
                scroll: "scroll";
                navigate: "navigate";
            }>>;
        }, z.core.$strict>>;
        stop: z.ZodEnum<{
            failed: "failed";
            concluded: "concluded";
            "cut-short": "cut-short";
        }>;
    }, z.core.$strict>>;
    modelCalls: z.ZodNumber;
    routeId: z.ZodString;
    decidedBy: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        file: "file";
        text: "text";
        state: "state";
        json: "json";
        visible: "visible";
        csv: "csv";
        "http-status": "http-status";
    }>>>;
}, z.core.$strict>;
export type E2EDisplayAgentNavigation = z.infer<typeof E2EDisplayAgentNavigationSchema>;
/** A row as display schema v2 (M1.3) wrote it. Strict: a v2 reader refuses anything a later version adds. Kept so stored v2 displays parse exactly as before. */
export declare const E2EDisplayScenarioV2Schema: z.ZodObject<{
    scenarioId: z.ZodString;
    title: z.ZodString;
    kind: z.ZodEnum<{
        api: "api";
        web: "web";
    }>;
    accountLabel: z.ZodString;
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        PASSED: "PASSED";
    }>;
    reason: z.ZodOptional<z.ZodString>;
    failedAssertion: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            file: "file";
            text: "text";
            state: "state";
            json: "json";
            visible: "visible";
            csv: "csv";
            "http-status": "http-status";
        }>;
        expected: z.ZodString;
        actual: z.ZodString;
    }, z.core.$strict>>;
    screenshotRef: z.ZodOptional<z.ZodObject<{
        sha256: z.ZodString;
        bytes: z.ZodNumber;
        contentType: z.ZodLiteral<"image/jpeg">;
    }, z.core.$strict>>;
    mockedOrigins: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
/** A row as display schema v3 writes it: a v2 row, and for an AI-navigated scenario how the AI navigated. */
export declare const E2EDisplayScenarioSchema: z.ZodObject<{
    agentNavigation: z.ZodOptional<z.ZodObject<{
        steps: z.ZodArray<z.ZodObject<{
            goal: z.ZodString;
            actedOn: z.ZodArray<z.ZodObject<{
                role: z.ZodString;
                name: z.ZodString;
                did: z.ZodOptional<z.ZodEnum<{
                    type: "type";
                    tap: "tap";
                    press: "press";
                    select: "select";
                    scroll: "scroll";
                    navigate: "navigate";
                }>>;
            }, z.core.$strict>>;
            stop: z.ZodEnum<{
                failed: "failed";
                concluded: "concluded";
                "cut-short": "cut-short";
            }>;
        }, z.core.$strict>>;
        modelCalls: z.ZodNumber;
        routeId: z.ZodString;
        decidedBy: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            file: "file";
            text: "text";
            state: "state";
            json: "json";
            visible: "visible";
            csv: "csv";
            "http-status": "http-status";
        }>>>;
    }, z.core.$strict>>;
    scenarioId: z.ZodString;
    title: z.ZodString;
    kind: z.ZodEnum<{
        api: "api";
        web: "web";
    }>;
    accountLabel: z.ZodString;
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        PASSED: "PASSED";
    }>;
    reason: z.ZodOptional<z.ZodString>;
    failedAssertion: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            file: "file";
            text: "text";
            state: "state";
            json: "json";
            visible: "visible";
            csv: "csv";
            "http-status": "http-status";
        }>;
        expected: z.ZodString;
        actual: z.ZodString;
    }, z.core.$strict>>;
    screenshotRef: z.ZodOptional<z.ZodObject<{
        sha256: z.ZodString;
        bytes: z.ZodNumber;
        contentType: z.ZodLiteral<"image/jpeg">;
    }, z.core.$strict>>;
    mockedOrigins: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type E2EDisplayScenario = z.infer<typeof E2EDisplayScenarioSchema>;
/** The baseline as display schema v2 (M1.3) wrote it: `UNAVAILABLE` is "it could not be run" and holds no rows. It is never a candidate round and never gates anything. */
export declare const E2EDisplayBaselineV2Schema: z.ZodObject<{
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        UNAVAILABLE: "UNAVAILABLE";
        PASSED: "PASSED";
    }>;
    scenarios: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        title: z.ZodString;
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
        }>;
        accountLabel: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASSED: "PASSED";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        failedAssertion: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                text: "text";
                state: "state";
                json: "json";
                visible: "visible";
                csv: "csv";
                "http-status": "http-status";
            }>;
            expected: z.ZodString;
            actual: z.ZodString;
        }, z.core.$strict>>;
        screenshotRef: z.ZodOptional<z.ZodObject<{
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            contentType: z.ZodLiteral<"image/jpeg">;
        }, z.core.$strict>>;
        mockedOrigins: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The reasons a baseline has no rows that the display puts into words. `agent-steps-only`: every scenario of the plan uses AI navigation, which runs only on the change. */
export declare const E2E_DISPLAY_BASELINE_REASONS: readonly ["agent-steps-only"];
/**
 * The informational round on the unchanged code, as display schema v3 writes it. `reason` says why a baseline that could not run did not (BASEREASON); `skippedAiScenarios` lists,
 * by id and title only, the AI-navigated scenarios a baseline that did run left out, because a baseline never runs the model. They are never result rows.
 */
export declare const E2EDisplayBaselineSchema: z.ZodObject<{
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        UNAVAILABLE: "UNAVAILABLE";
        PASSED: "PASSED";
    }>;
    scenarios: z.ZodArray<z.ZodObject<{
        agentNavigation: z.ZodOptional<z.ZodObject<{
            steps: z.ZodArray<z.ZodObject<{
                goal: z.ZodString;
                actedOn: z.ZodArray<z.ZodObject<{
                    role: z.ZodString;
                    name: z.ZodString;
                    did: z.ZodOptional<z.ZodEnum<{
                        type: "type";
                        tap: "tap";
                        press: "press";
                        select: "select";
                        scroll: "scroll";
                        navigate: "navigate";
                    }>>;
                }, z.core.$strict>>;
                stop: z.ZodEnum<{
                    failed: "failed";
                    concluded: "concluded";
                    "cut-short": "cut-short";
                }>;
            }, z.core.$strict>>;
            modelCalls: z.ZodNumber;
            routeId: z.ZodString;
            decidedBy: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                file: "file";
                text: "text";
                state: "state";
                json: "json";
                visible: "visible";
                csv: "csv";
                "http-status": "http-status";
            }>>>;
        }, z.core.$strict>>;
        scenarioId: z.ZodString;
        title: z.ZodString;
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
        }>;
        accountLabel: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASSED: "PASSED";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        failedAssertion: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                text: "text";
                state: "state";
                json: "json";
                visible: "visible";
                csv: "csv";
                "http-status": "http-status";
            }>;
            expected: z.ZodString;
            actual: z.ZodString;
        }, z.core.$strict>>;
        screenshotRef: z.ZodOptional<z.ZodObject<{
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            contentType: z.ZodLiteral<"image/jpeg">;
        }, z.core.$strict>>;
        mockedOrigins: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    reason: z.ZodOptional<z.ZodEnum<{
        "agent-steps-only": "agent-steps-only";
    }>>;
    skippedAiScenarios: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        title: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type E2EDisplayBaseline = z.infer<typeof E2EDisplayBaselineSchema>;
export declare const E2EScenarioResultsSchema: z.ZodObject<{
    scenarios: z.ZodArray<z.ZodObject<{
        agentNavigation: z.ZodOptional<z.ZodObject<{
            steps: z.ZodArray<z.ZodObject<{
                goal: z.ZodString;
                actedOn: z.ZodArray<z.ZodObject<{
                    role: z.ZodString;
                    name: z.ZodString;
                    did: z.ZodOptional<z.ZodEnum<{
                        type: "type";
                        tap: "tap";
                        press: "press";
                        select: "select";
                        scroll: "scroll";
                        navigate: "navigate";
                    }>>;
                }, z.core.$strict>>;
                stop: z.ZodEnum<{
                    failed: "failed";
                    concluded: "concluded";
                    "cut-short": "cut-short";
                }>;
            }, z.core.$strict>>;
            modelCalls: z.ZodNumber;
            routeId: z.ZodString;
            decidedBy: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                file: "file";
                text: "text";
                state: "state";
                json: "json";
                visible: "visible";
                csv: "csv";
                "http-status": "http-status";
            }>>>;
        }, z.core.$strict>>;
        scenarioId: z.ZodString;
        title: z.ZodString;
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
        }>;
        accountLabel: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASSED: "PASSED";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        failedAssertion: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                text: "text";
                state: "state";
                json: "json";
                visible: "visible";
                csv: "csv";
                "http-status": "http-status";
            }>;
            expected: z.ZodString;
            actual: z.ZodString;
        }, z.core.$strict>>;
        screenshotRef: z.ZodOptional<z.ZodObject<{
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            contentType: z.ZodLiteral<"image/jpeg">;
        }, z.core.$strict>>;
        mockedOrigins: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    baseline: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            UNAVAILABLE: "UNAVAILABLE";
            PASSED: "PASSED";
        }>;
        scenarios: z.ZodArray<z.ZodObject<{
            agentNavigation: z.ZodOptional<z.ZodObject<{
                steps: z.ZodArray<z.ZodObject<{
                    goal: z.ZodString;
                    actedOn: z.ZodArray<z.ZodObject<{
                        role: z.ZodString;
                        name: z.ZodString;
                        did: z.ZodOptional<z.ZodEnum<{
                            type: "type";
                            tap: "tap";
                            press: "press";
                            select: "select";
                            scroll: "scroll";
                            navigate: "navigate";
                        }>>;
                    }, z.core.$strict>>;
                    stop: z.ZodEnum<{
                        failed: "failed";
                        concluded: "concluded";
                        "cut-short": "cut-short";
                    }>;
                }, z.core.$strict>>;
                modelCalls: z.ZodNumber;
                routeId: z.ZodString;
                decidedBy: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    state: "state";
                    json: "json";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>>;
            }, z.core.$strict>>;
            scenarioId: z.ZodString;
            title: z.ZodString;
            kind: z.ZodEnum<{
                api: "api";
                web: "web";
            }>;
            accountLabel: z.ZodString;
            status: z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                PASSED: "PASSED";
            }>;
            reason: z.ZodOptional<z.ZodString>;
            failedAssertion: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    file: "file";
                    text: "text";
                    state: "state";
                    json: "json";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>;
                expected: z.ZodString;
                actual: z.ZodString;
            }, z.core.$strict>>;
            screenshotRef: z.ZodOptional<z.ZodObject<{
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                contentType: z.ZodLiteral<"image/jpeg">;
            }, z.core.$strict>>;
            mockedOrigins: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        reason: z.ZodOptional<z.ZodEnum<{
            "agent-steps-only": "agent-steps-only";
        }>>;
        skippedAiScenarios: z.ZodOptional<z.ZodArray<z.ZodObject<{
            scenarioId: z.ZodString;
            title: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EScenarioResults = z.infer<typeof E2EScenarioResultsSchema>;
/** Pure read projection. It consumes the entire plan, authoritative current round, and accepted group results. */
export declare function buildE2ESharedView(input: {
    plan: unknown;
    currentRound: unknown;
    results: readonly unknown[];
    setup: unknown;
    actor: "owner" | "viewer";
    control?: {
        policyPresent: boolean;
        workflowPhase: string | null;
        ownerActionProposals: readonly ("review-setup" | "retry-run" | "connect-runtime")[];
    };
}): E2ESharedView;
export { E2ESharedSetupViewSchema, E2ESharedViewSchema } from "./e2e-view.js";
