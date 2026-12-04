import { z } from "zod";
export declare const SecondReviewPickerEntrySchema: z.ZodObject<{
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    company: z.ZodString;
    costUsd: z.ZodOptional<z.ZodNumber>;
    eligible: z.ZodBoolean;
    ineligibleWhy: z.ZodOptional<z.ZodEnum<{
        "same-company": "same-company";
        "company-unknown": "company-unknown";
    }>>;
    notes: z.ZodArray<z.ZodString>;
    suggested: z.ZodBoolean;
    suggestionReason: z.ZodOptional<z.ZodString>;
    trackRecord: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const SecondReviewTrackRecordViewSchema: z.ZodObject<{
    model: z.ZodString;
    days: z.ZodNumber;
    firstAt: z.ZodOptional<z.ZodString>;
    lastAt: z.ZodOptional<z.ZodString>;
    reviews: z.ZodNumber;
    findings: z.ZodNumber;
    agreed: z.ZodNumber;
    wrong: z.ZodNumber;
    open: z.ZodNumber;
    caughtMissedByFirst: z.ZodNumber;
}, z.core.$strict>;
export type SecondReviewTrackRecordView = z.infer<typeof SecondReviewTrackRecordViewSchema>;
export declare const SecondReviewEvidenceViewSchema: z.ZodObject<{
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    holds: z.ZodBoolean;
    verdict: z.ZodNullable<z.ZodObject<{
        recordedAt: z.ZodString;
        withdrawn: z.ZodBoolean;
        shadowDays: z.ZodNumber;
        shadowFindings: z.ZodNumber;
        shadowAgreed: z.ZodNumber;
        shadowPassed: z.ZodBoolean;
    }, z.core.$strict>>;
    replay: z.ZodNullable<z.ZodObject<{
        tasks: z.ZodNumber;
        knownDefects: z.ZodNumber;
        plantedBugs: z.ZodNumber;
        baselineCaught: z.ZodNumber;
        bothCaught: z.ZodNumber;
        extraCatches: z.ZodNumber;
        dismissedBlocking: z.ZodNumber;
        passed: z.ZodBoolean;
        failures: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const SecondReviewPendingViewSchema: z.ZodObject<{
    changeId: z.ZodString;
    scope: z.ZodEnum<{
        project: "project";
        company: "company";
    }>;
    project: z.ZodOptional<z.ZodString>;
    from: z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>;
    to: z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>;
    proposedByYou: z.ZodBoolean;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export declare const SecondReviewStateSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>;
    modes: z.ZodObject<{
        company: z.ZodEnum<{
            off: "off";
            on: "on";
            shadow: "shadow";
        }>;
        project: z.ZodNullable<z.ZodEnum<{
            off: "off";
            on: "on";
            shadow: "shadow";
        }>>;
        effective: z.ZodEnum<{
            off: "off";
            on: "on";
            shadow: "shadow";
        }>;
    }, z.core.$strict>;
    fitKnown: z.ZodOptional<z.ZodBoolean>;
    pendingLowering: z.ZodBoolean;
    pending: z.ZodOptional<z.ZodArray<z.ZodObject<{
        changeId: z.ZodString;
        scope: z.ZodEnum<{
            project: "project";
            company: "company";
        }>;
        project: z.ZodOptional<z.ZodString>;
        from: z.ZodEnum<{
            off: "off";
            on: "on";
            shadow: "shadow";
        }>;
        to: z.ZodEnum<{
            off: "off";
            on: "on";
            shadow: "shadow";
        }>;
        proposedByYou: z.ZodBoolean;
        expiresAt: z.ZodString;
    }, z.core.$strict>>>;
    evidence: z.ZodNullable<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        holds: z.ZodBoolean;
        verdict: z.ZodNullable<z.ZodObject<{
            recordedAt: z.ZodString;
            withdrawn: z.ZodBoolean;
            shadowDays: z.ZodNumber;
            shadowFindings: z.ZodNumber;
            shadowAgreed: z.ZodNumber;
            shadowPassed: z.ZodBoolean;
        }, z.core.$strict>>;
        replay: z.ZodNullable<z.ZodObject<{
            tasks: z.ZodNumber;
            knownDefects: z.ZodNumber;
            plantedBugs: z.ZodNumber;
            baselineCaught: z.ZodNumber;
            bothCaught: z.ZodNumber;
            extraCatches: z.ZodNumber;
            dismissedBlocking: z.ZodNumber;
            passed: z.ZodBoolean;
            failures: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    trackRecord: z.ZodNullable<z.ZodObject<{
        model: z.ZodString;
        days: z.ZodNumber;
        firstAt: z.ZodOptional<z.ZodString>;
        lastAt: z.ZodOptional<z.ZodString>;
        reviews: z.ZodNumber;
        findings: z.ZodNumber;
        agreed: z.ZodNumber;
        wrong: z.ZodNumber;
        open: z.ZodNumber;
        caughtMissedByFirst: z.ZodNumber;
    }, z.core.$strict>>;
    notice: z.ZodNullable<z.ZodObject<{
        key: z.ZodString;
        code: z.ZodString;
        seen: z.ZodBoolean;
        lines: z.ZodArray<z.ZodString>;
        createdAt: z.ZodString;
    }, z.core.$strict>>;
    context: z.ZodEnum<{
        change_only: "change_only";
        same_as_first: "same_as_first";
    }>;
    alsoSees: z.ZodNullable<z.ZodString>;
    models: z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        company: z.ZodString;
        costUsd: z.ZodOptional<z.ZodNumber>;
        eligible: z.ZodBoolean;
        ineligibleWhy: z.ZodOptional<z.ZodEnum<{
            "same-company": "same-company";
            "company-unknown": "company-unknown";
        }>>;
        notes: z.ZodArray<z.ZodString>;
        suggested: z.ZodBoolean;
        suggestionReason: z.ZodOptional<z.ZodString>;
        trackRecord: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    suggested: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    typicalReview: z.ZodObject<{
        input: z.ZodNumber;
        output: z.ZodNumber;
    }, z.core.$strict>;
    choice: z.ZodNullable<z.ZodObject<{
        models: z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    projectNarrowing: z.ZodNullable<z.ZodObject<{
        models: z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    current: z.ZodObject<{
        source: z.ZodEnum<{
            default: "default";
            none: "none";
            company: "company";
            choice: "choice";
        }>;
        models: z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        line: z.ZodOptional<z.ZodString>;
        reason: z.ZodOptional<z.ZodString>;
        skipped: z.ZodOptional<z.ZodArray<z.ZodObject<{
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            why: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SecondReviewState = z.infer<typeof SecondReviewStateSchema>;
export declare const SecondReviewStateReaderSchema: z.ZodType<{
    mode: "unknown" | "off" | "on" | "shadow";
    modes: {
        company: "unknown" | "off" | "on" | "shadow";
        project: "unknown" | "off" | "on" | "shadow" | null;
        effective: "unknown" | "off" | "on" | "shadow";
    } & {
        [other: string]: unknown;
    };
    pendingLowering: boolean;
    evidence: ({
        model: {
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        };
        holds: boolean;
        verdict: ({
            recordedAt: string;
            withdrawn: boolean;
            shadowDays: number;
            shadowFindings: number;
            shadowAgreed: number;
            shadowPassed: boolean;
        } & {
            [other: string]: unknown;
        }) | null;
        replay: ({
            tasks: number;
            knownDefects: number;
            plantedBugs: number;
            baselineCaught: number;
            bothCaught: number;
            extraCatches: number;
            dismissedBlocking: number;
            passed: boolean;
            failures: string[];
        } & {
            [other: string]: unknown;
        }) | null;
    } & {
        [other: string]: unknown;
    }) | null;
    trackRecord: ({
        model: string;
        days: number;
        reviews: number;
        findings: number;
        agreed: number;
        wrong: number;
        open: number;
        caughtMissedByFirst: number;
        firstAt?: string | undefined;
        lastAt?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | null;
    notice: ({
        key: string;
        code: string;
        seen: boolean;
        lines: string[];
        createdAt: string;
    } & {
        [other: string]: unknown;
    }) | null;
    context: "unknown" | "change_only" | "same_as_first";
    alsoSees: string | null;
    models: ({
        model: {
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        };
        company: string;
        eligible: boolean;
        notes: string[];
        suggested: boolean;
        costUsd?: number | undefined;
        ineligibleWhy?: "unknown" | "same-company" | "company-unknown" | undefined;
        suggestionReason?: string | undefined;
        trackRecord?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    suggested: ({
        provider: string;
        modelId: string;
    } & {
        [other: string]: unknown;
    })[];
    typicalReview: {
        input: number;
        output: number;
    } & {
        [other: string]: unknown;
    };
    choice: ({
        models: ({
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | null;
    projectNarrowing: ({
        models: ({
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | null;
    current: {
        source: "unknown" | "default" | "none" | "company" | "choice";
        models: ({
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        })[];
        line?: string | undefined;
        reason?: string | undefined;
        skipped?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            why: string;
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    };
    fitKnown?: boolean | undefined;
    pending?: ({
        changeId: string;
        scope: "unknown" | "project" | "company";
        from: "unknown" | "off" | "on" | "shadow";
        to: "unknown" | "off" | "on" | "shadow";
        proposedByYou: boolean;
        expiresAt: string;
        project?: string | undefined;
    } & {
        [other: string]: unknown;
    })[] | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    mode: "unknown" | "off" | "on" | "shadow";
    modes: {
        company: "unknown" | "off" | "on" | "shadow";
        project: "unknown" | "off" | "on" | "shadow" | null;
        effective: "unknown" | "off" | "on" | "shadow";
    } & {
        [other: string]: unknown;
    };
    pendingLowering: boolean;
    evidence: ({
        model: {
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        };
        holds: boolean;
        verdict: ({
            recordedAt: string;
            withdrawn: boolean;
            shadowDays: number;
            shadowFindings: number;
            shadowAgreed: number;
            shadowPassed: boolean;
        } & {
            [other: string]: unknown;
        }) | null;
        replay: ({
            tasks: number;
            knownDefects: number;
            plantedBugs: number;
            baselineCaught: number;
            bothCaught: number;
            extraCatches: number;
            dismissedBlocking: number;
            passed: boolean;
            failures: string[];
        } & {
            [other: string]: unknown;
        }) | null;
    } & {
        [other: string]: unknown;
    }) | null;
    trackRecord: ({
        model: string;
        days: number;
        reviews: number;
        findings: number;
        agreed: number;
        wrong: number;
        open: number;
        caughtMissedByFirst: number;
        firstAt?: string | undefined;
        lastAt?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | null;
    notice: ({
        key: string;
        code: string;
        seen: boolean;
        lines: string[];
        createdAt: string;
    } & {
        [other: string]: unknown;
    }) | null;
    context: "unknown" | "change_only" | "same_as_first";
    alsoSees: string | null;
    models: ({
        model: {
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        };
        company: string;
        eligible: boolean;
        notes: string[];
        suggested: boolean;
        costUsd?: number | undefined;
        ineligibleWhy?: "unknown" | "same-company" | "company-unknown" | undefined;
        suggestionReason?: string | undefined;
        trackRecord?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    suggested: ({
        provider: string;
        modelId: string;
    } & {
        [other: string]: unknown;
    })[];
    typicalReview: {
        input: number;
        output: number;
    } & {
        [other: string]: unknown;
    };
    choice: ({
        models: ({
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | null;
    projectNarrowing: ({
        models: ({
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | null;
    current: {
        source: "unknown" | "default" | "none" | "company" | "choice";
        models: ({
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        })[];
        line?: string | undefined;
        reason?: string | undefined;
        skipped?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            why: string;
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    };
    fitKnown?: boolean | undefined;
    pending?: ({
        changeId: string;
        scope: "unknown" | "project" | "company";
        from: "unknown" | "off" | "on" | "shadow";
        to: "unknown" | "off" | "on" | "shadow";
        proposedByYou: boolean;
        expiresAt: string;
        project?: string | undefined;
    } & {
        [other: string]: unknown;
    })[] | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** What the app sends. The server decides who may; a refusal comes back in its own words. */
export declare const SecondReviewBodySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"choose">;
    primary: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    backup: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"clear">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"context">;
    context: z.ZodEnum<{
        change_only: "change_only";
        same_as_first: "same_as_first";
    }>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"mode">;
    scope: z.ZodLiteral<"company">;
    mode: z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"approve-mode">;
    changeId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"cancel-mode">;
    changeId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"withdraw">;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"notice-seen">;
    key: z.ZodString;
}, z.core.$strict>], "action">;
export type SecondReviewBody = z.infer<typeof SecondReviewBodySchema>;
/** 200 `applied` / `cancelled`, or 202 `needs_approval` (a lowering waits for a different admin). Fields the server adds are kept. */
export declare const SecondReviewAnswerSchema: z.ZodObject<{
    status: z.ZodEnum<{
        cancelled: "cancelled";
        applied: "applied";
        needs_approval: "needs_approval";
    }>;
    changeId: z.ZodOptional<z.ZodString>;
    mode: z.ZodOptional<z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>>;
}, z.core.$strict>;
export declare const SecondReviewAnswerReaderSchema: z.ZodType<{
    status: "unknown" | "cancelled" | "applied" | "needs_approval";
    changeId?: string | undefined;
    mode?: "unknown" | "off" | "on" | "shadow" | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    status: "unknown" | "cancelled" | "applied" | "needs_approval";
    changeId?: string | undefined;
    mode?: "unknown" | "off" | "on" | "shadow" | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** The task page's "I've seen it" for "Second review did not run" (the merge gate), sent to the task's acknowledge route. */
export declare const SecondReviewTaskViewSchema: z.ZodObject<{
    lines: z.ZodArray<z.ZodString>;
    needsAcknowledgement: z.ZodBoolean;
    acknowledged: z.ZodBoolean;
}, z.core.$strict>;
export type SecondReviewTaskView = z.infer<typeof SecondReviewTaskViewSchema>;
