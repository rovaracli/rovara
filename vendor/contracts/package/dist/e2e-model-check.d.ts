import { z } from "zod";
/**
 * The on-account model check of the AI browser-test agent (M1.4 Task 4.10C): what the broker asks the qualified runner to do and what the runner answers, over the two keys the
 * runner's transport grant already allows (`e2e-runtime/<role unique ID>:<instance ID>/canary-request.json` and `canary-result.json`).
 *
 * Two kinds: `discover` (list the models the account sees; no model call) and `drive` (the driving test: one call, then a small navigation of the built-in fixture, under a strict
 * budget that the request cannot raise). A result carries digests and counts only: no prompt, no answer, no provider message text.
 */
export declare const E2E_MODEL_CHECK_REQUEST_SCHEMA: "rovara-e2e-model-check-request/v2";
export declare const E2E_MODEL_CHECK_RESULT_SCHEMA: "rovara-e2e-model-check-result/v2";
/** The driving test's whole budget. The worker enforces it on the whole test, retries and the navigation step together; a request cannot raise any of it. */
export declare const DRIVING_TEST_BUDGET: Readonly<{
    readonly maxCalls: 6;
    readonly maxInputTokensTotal: 36000;
    readonly maxOutputTokensPerCall: 512;
    readonly maxActions: 3;
    readonly stepDeadlineMs: 90000;
    readonly testDeadlineMs: 300000;
}>;
/** The case ids of the driving test's two phases in its receipts: the single first call, and the navigation of the fixture app. */
export declare const DRIVING_TEST_FIRST_CALL_CASE_ID = "model-check";
/** A runner serves at most this many checks in its life (a requalification starts a new runner). */
export declare const MODEL_CHECK_MAX_PER_RUNNER = 12;
/** The least time between two checks on one runner. */
export declare const MODEL_CHECK_MIN_SPACING_MS = 60000;
export declare const E2EModelCheckRequestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-check-request/v2">;
    checkId: z.ZodString;
    kind: z.ZodEnum<{
        drive: "drive";
        discover: "discover";
    }>;
    routeId: z.ZodOptional<z.ZodString>;
    definitionDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type E2EModelCheckRequest = z.infer<typeof E2EModelCheckRequestSchema>;
export declare const E2E_MODEL_CHECK_REFUSALS: readonly ["check-request-invalid", "served-limit", "agent-route-not-approved", "model-route-changed-reapprove", "model-environment-unsafe", "too-soon"];
export type E2EModelCheckRefusal = (typeof E2E_MODEL_CHECK_REFUSALS)[number];
export declare const ModelDiscoveryReportSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-model-discovery/v1">;
    provider: z.ZodEnum<{
        anthropic: "anthropic";
        openai: "openai";
        "amazon-bedrock": "amazon-bedrock";
        openrouter: "openrouter";
    }>;
    checkedAt: z.ZodString;
    status: z.ZodEnum<{
        unverified: "unverified";
        listed: "listed";
    }>;
    unverifiedReason: z.ZodOptional<z.ZodEnum<{
        unknown: "unknown";
        "key-rejected": "key-rejected";
        unreachable: "unreachable";
        "access-denied": "access-denied";
        "not-supported": "not-supported";
    }>>;
    models: z.ZodArray<z.ZodObject<{
        modelId: z.ZodString;
        visible: z.ZodBoolean;
        state: z.ZodEnum<{
            available: "available";
            "needs-access": "needs-access";
            "not-in-region": "not-in-region";
            "limit-zero": "limit-zero";
            listed: "listed";
        }>;
        quotas: z.ZodArray<z.ZodObject<{
            scope: z.ZodEnum<{
                global: "global";
                geographic: "geographic";
            }>;
            code: z.ZodNullable<z.ZodString>;
            tokensPerMinute: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strict>>;
        signals: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** What the driving test found, from the runner's own account: counts, the receipts of every call it made, and what the executor's report says of the navigation step. */
export declare const E2EDrivingTestFindingSchema: z.ZodObject<{
    routeId: z.ZodString;
    routeRevision: z.ZodString;
    definitionDigest: z.ZodString;
    provider: z.ZodEnum<{
        anthropic: "anthropic";
        openai: "openai";
        "amazon-bedrock": "amazon-bedrock";
        openrouter: "openrouter";
    }>;
    modelId: z.ZodString;
    payloadShape: z.ZodEnum<{
        minimal: "minimal";
        standard: "standard";
    }>;
    outcome: z.ZodEnum<{
        failed: "failed";
        passed: "passed";
    }>;
    failure: z.ZodNullable<z.ZodObject<{
        class: z.ZodEnum<{
            unknown: "unknown";
            "limit-or-rate-limited": "limit-or-rate-limited";
            "key-rejected": "key-rejected";
            "model-not-found": "model-not-found";
            unreachable: "unreachable";
            "request-rejected": "request-rejected";
            "provider-outage": "provider-outage";
            "secret-unreadable": "secret-unreadable";
            "not-in-catalog": "not-in-catalog";
        }>;
        signal: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>>;
    calls: z.ZodNumber;
    inputTokens: z.ZodNumber;
    outputTokens: z.ZodNumber;
    caseVerdict: z.ZodEnum<{
        unknown: "unknown";
        none: "none";
        failed: "failed";
        passed: "passed";
    }>;
    caseCode: z.ZodNullable<z.ZodString>;
    receipts: z.ZodArray<z.ZodObject<{
        receiptId: z.ZodString;
        runId: z.ZodString;
        caseId: z.ZodString;
        stepIndex: z.ZodNumber;
        callIndex: z.ZodNumber;
        routeId: z.ZodString;
        routeRevision: z.ZodString;
        provider: z.ZodEnum<{
            anthropic: "anthropic";
            openai: "openai";
            "amazon-bedrock": "amazon-bedrock";
            openrouter: "openrouter";
            "rovara-scripted": "rovara-scripted";
        }>;
        modelId: z.ZodString;
        startedAt: z.ZodString;
        inputTokens: z.ZodNumber;
        outputTokens: z.ZodNumber;
        latencyMs: z.ZodNumber;
        servedModelId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        servedUpstream: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        promptSha256: z.ZodString;
        responseSha256: z.ZodNullable<z.ZodString>;
        outcome: z.ZodEnum<{
            ok: "ok";
            budget: "budget";
            timeout: "timeout";
            "provider-error": "provider-error";
            "refused-credential-match": "refused-credential-match";
            "refused-protocol": "refused-protocol";
            "refused-busy": "refused-busy";
            "invalid-output": "invalid-output";
        }>;
        failure: z.ZodOptional<z.ZodObject<{
            class: z.ZodEnum<{
                unknown: "unknown";
                "limit-or-rate-limited": "limit-or-rate-limited";
                "key-rejected": "key-rejected";
                "model-not-found": "model-not-found";
                unreachable: "unreachable";
                "request-rejected": "request-rejected";
                "provider-outage": "provider-outage";
                "secret-unreadable": "secret-unreadable";
                "not-in-catalog": "not-in-catalog";
            }>;
            signal: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    reported: z.ZodNullable<z.ZodObject<{
        modelCalls: z.ZodNumber;
        downloads: z.ZodNumber;
        csvPassed: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EDrivingTestFinding = z.infer<typeof E2EDrivingTestFindingSchema>;
export declare const E2EModelCheckResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-check-result/v2">;
    status: z.ZodLiteral<"refused">;
    code: z.ZodEnum<{
        "agent-route-not-approved": "agent-route-not-approved";
        "model-route-changed-reapprove": "model-route-changed-reapprove";
        "check-request-invalid": "check-request-invalid";
        "served-limit": "served-limit";
        "model-environment-unsafe": "model-environment-unsafe";
        "too-soon": "too-soon";
    }>;
    checkId: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-check-result/v2">;
    status: z.ZodLiteral<"failed">;
    reason: z.ZodString;
    checkId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-check-result/v2">;
    status: z.ZodLiteral<"discovered">;
    checkId: z.ZodString;
    discovery: z.ZodObject<{
        schemaVersion: z.ZodLiteral<"rovara-model-discovery/v1">;
        provider: z.ZodEnum<{
            anthropic: "anthropic";
            openai: "openai";
            "amazon-bedrock": "amazon-bedrock";
            openrouter: "openrouter";
        }>;
        checkedAt: z.ZodString;
        status: z.ZodEnum<{
            unverified: "unverified";
            listed: "listed";
        }>;
        unverifiedReason: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            "key-rejected": "key-rejected";
            unreachable: "unreachable";
            "access-denied": "access-denied";
            "not-supported": "not-supported";
        }>>;
        models: z.ZodArray<z.ZodObject<{
            modelId: z.ZodString;
            visible: z.ZodBoolean;
            state: z.ZodEnum<{
                available: "available";
                "needs-access": "needs-access";
                "not-in-region": "not-in-region";
                "limit-zero": "limit-zero";
                listed: "listed";
            }>;
            quotas: z.ZodArray<z.ZodObject<{
                scope: z.ZodEnum<{
                    global: "global";
                    geographic: "geographic";
                }>;
                code: z.ZodNullable<z.ZodString>;
                tokensPerMinute: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>>;
            signals: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-check-result/v2">;
    status: z.ZodLiteral<"driven">;
    checkId: z.ZodString;
    drive: z.ZodObject<{
        routeId: z.ZodString;
        routeRevision: z.ZodString;
        definitionDigest: z.ZodString;
        provider: z.ZodEnum<{
            anthropic: "anthropic";
            openai: "openai";
            "amazon-bedrock": "amazon-bedrock";
            openrouter: "openrouter";
        }>;
        modelId: z.ZodString;
        payloadShape: z.ZodEnum<{
            minimal: "minimal";
            standard: "standard";
        }>;
        outcome: z.ZodEnum<{
            failed: "failed";
            passed: "passed";
        }>;
        failure: z.ZodNullable<z.ZodObject<{
            class: z.ZodEnum<{
                unknown: "unknown";
                "limit-or-rate-limited": "limit-or-rate-limited";
                "key-rejected": "key-rejected";
                "model-not-found": "model-not-found";
                unreachable: "unreachable";
                "request-rejected": "request-rejected";
                "provider-outage": "provider-outage";
                "secret-unreadable": "secret-unreadable";
                "not-in-catalog": "not-in-catalog";
            }>;
            signal: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>>;
        calls: z.ZodNumber;
        inputTokens: z.ZodNumber;
        outputTokens: z.ZodNumber;
        caseVerdict: z.ZodEnum<{
            unknown: "unknown";
            none: "none";
            failed: "failed";
            passed: "passed";
        }>;
        caseCode: z.ZodNullable<z.ZodString>;
        receipts: z.ZodArray<z.ZodObject<{
            receiptId: z.ZodString;
            runId: z.ZodString;
            caseId: z.ZodString;
            stepIndex: z.ZodNumber;
            callIndex: z.ZodNumber;
            routeId: z.ZodString;
            routeRevision: z.ZodString;
            provider: z.ZodEnum<{
                anthropic: "anthropic";
                openai: "openai";
                "amazon-bedrock": "amazon-bedrock";
                openrouter: "openrouter";
                "rovara-scripted": "rovara-scripted";
            }>;
            modelId: z.ZodString;
            startedAt: z.ZodString;
            inputTokens: z.ZodNumber;
            outputTokens: z.ZodNumber;
            latencyMs: z.ZodNumber;
            servedModelId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            servedUpstream: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            promptSha256: z.ZodString;
            responseSha256: z.ZodNullable<z.ZodString>;
            outcome: z.ZodEnum<{
                ok: "ok";
                budget: "budget";
                timeout: "timeout";
                "provider-error": "provider-error";
                "refused-credential-match": "refused-credential-match";
                "refused-protocol": "refused-protocol";
                "refused-busy": "refused-busy";
                "invalid-output": "invalid-output";
            }>;
            failure: z.ZodOptional<z.ZodObject<{
                class: z.ZodEnum<{
                    unknown: "unknown";
                    "limit-or-rate-limited": "limit-or-rate-limited";
                    "key-rejected": "key-rejected";
                    "model-not-found": "model-not-found";
                    unreachable: "unreachable";
                    "request-rejected": "request-rejected";
                    "provider-outage": "provider-outage";
                    "secret-unreadable": "secret-unreadable";
                    "not-in-catalog": "not-in-catalog";
                }>;
                signal: z.ZodNullable<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        reported: z.ZodNullable<z.ZodObject<{
            modelCalls: z.ZodNumber;
            downloads: z.ZodNumber;
            csvPassed: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>], "status">;
export type E2EModelCheckResult = z.infer<typeof E2EModelCheckResultSchema>;
