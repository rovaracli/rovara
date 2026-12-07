import { z } from "zod";
export declare const RATING_JOBS: readonly ["plan_check", "code_review", "security_review", "build", "quick"];
export declare const RatingJobSchema: z.ZodEnum<{
    build: "build";
    plan_check: "plan_check";
    code_review: "code_review";
    security_review: "security_review";
    quick: "quick";
}>;
export type RatingJob = z.infer<typeof RatingJobSchema>;
export declare const RATING_BANDS: readonly ["full", "light", "none"];
export declare const RatingBandSchema: z.ZodEnum<{
    none: "none";
    light: "light";
    full: "full";
}>;
export type RatingBand = z.infer<typeof RatingBandSchema>;
export declare const RATING_SOURCES: readonly ["stop-gap", "gating-test", "real-tasks", "operator-removed"];
export declare const RatingSourceSchema: z.ZodEnum<{
    "stop-gap": "stop-gap";
    "gating-test": "gating-test";
    "real-tasks": "real-tasks";
    "operator-removed": "operator-removed";
}>;
export type RatingSource = z.infer<typeof RatingSourceSchema>;
export declare const OfferedRatingScoreSchema: z.ZodObject<{
    caught: z.ZodNumber;
    of: z.ZodNumber;
    wrongBlocks: z.ZodNumber;
    ofCorrect: z.ZodNumber;
}, z.core.$strict>;
/** One job's rating as the gateway sends it. `at` is a date (`2026-12-06`) or a time (`2026-12-06T10:00:00.000Z`). */
export declare const OfferedJobRatingSchema: z.ZodObject<{
    band: z.ZodEnum<{
        none: "none";
        light: "light";
        full: "full";
    }>;
    source: z.ZodEnum<{
        "stop-gap": "stop-gap";
        "gating-test": "gating-test";
        "real-tasks": "real-tasks";
        "operator-removed": "operator-removed";
    }>;
    at: z.ZodString;
    score: z.ZodOptional<z.ZodObject<{
        caught: z.ZodNumber;
        of: z.ZodNumber;
        wrongBlocks: z.ZodNumber;
        ofCorrect: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type OfferedJobRating = z.infer<typeof OfferedJobRatingSchema>;
export declare const OfferedRatingsSchema: z.ZodObject<{
    plan_check: z.ZodOptional<z.ZodObject<{
        band: z.ZodEnum<{
            none: "none";
            light: "light";
            full: "full";
        }>;
        source: z.ZodEnum<{
            "stop-gap": "stop-gap";
            "gating-test": "gating-test";
            "real-tasks": "real-tasks";
            "operator-removed": "operator-removed";
        }>;
        at: z.ZodString;
        score: z.ZodOptional<z.ZodObject<{
            caught: z.ZodNumber;
            of: z.ZodNumber;
            wrongBlocks: z.ZodNumber;
            ofCorrect: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    code_review: z.ZodOptional<z.ZodObject<{
        band: z.ZodEnum<{
            none: "none";
            light: "light";
            full: "full";
        }>;
        source: z.ZodEnum<{
            "stop-gap": "stop-gap";
            "gating-test": "gating-test";
            "real-tasks": "real-tasks";
            "operator-removed": "operator-removed";
        }>;
        at: z.ZodString;
        score: z.ZodOptional<z.ZodObject<{
            caught: z.ZodNumber;
            of: z.ZodNumber;
            wrongBlocks: z.ZodNumber;
            ofCorrect: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    security_review: z.ZodOptional<z.ZodObject<{
        band: z.ZodEnum<{
            none: "none";
            light: "light";
            full: "full";
        }>;
        source: z.ZodEnum<{
            "stop-gap": "stop-gap";
            "gating-test": "gating-test";
            "real-tasks": "real-tasks";
            "operator-removed": "operator-removed";
        }>;
        at: z.ZodString;
        score: z.ZodOptional<z.ZodObject<{
            caught: z.ZodNumber;
            of: z.ZodNumber;
            wrongBlocks: z.ZodNumber;
            ofCorrect: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    build: z.ZodOptional<z.ZodObject<{
        band: z.ZodEnum<{
            none: "none";
            light: "light";
            full: "full";
        }>;
        source: z.ZodEnum<{
            "stop-gap": "stop-gap";
            "gating-test": "gating-test";
            "real-tasks": "real-tasks";
            "operator-removed": "operator-removed";
        }>;
        at: z.ZodString;
        score: z.ZodOptional<z.ZodObject<{
            caught: z.ZodNumber;
            of: z.ZodNumber;
            wrongBlocks: z.ZodNumber;
            ofCorrect: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    quick: z.ZodOptional<z.ZodObject<{
        band: z.ZodEnum<{
            none: "none";
            light: "light";
            full: "full";
        }>;
        source: z.ZodEnum<{
            "stop-gap": "stop-gap";
            "gating-test": "gating-test";
            "real-tasks": "real-tasks";
            "operator-removed": "operator-removed";
        }>;
        at: z.ZodString;
        score: z.ZodOptional<z.ZodObject<{
            caught: z.ZodNumber;
            of: z.ZodNumber;
            wrongBlocks: z.ZodNumber;
            ofCorrect: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type OfferedRatings = z.infer<typeof OfferedRatingsSchema>;
export declare const OfferedLifecycleSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    state: z.ZodLiteral<"active">;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"retiring">;
    legacyAt: z.ZodOptional<z.ZodString>;
    endOfLifeAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "state">;
export type OfferedLifecycle = z.infer<typeof OfferedLifecycleSchema>;
export declare const OfferedStatusSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    state: z.ZodLiteral<"ok">;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"waiting_for_check">;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"failed_check">;
    reason: z.ZodString;
}, z.core.$strict>], "state">;
export type OfferedStatus = z.infer<typeof OfferedStatusSchema>;
/** The words for a model's status, the same wherever one is shown (the step models card, the task). Undefined for `ok`. */
export declare function offeredStatusLine(status: OfferedStatus | undefined): string | undefined;
