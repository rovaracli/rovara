import { z } from "zod";
/** The callback action, its own purpose: a capability for any other action (or `model-access` alone) is refused. */
export declare const EVAL_PLAN_DELIVERY_ACTION: "eval-plan";
/** The largest answer the broker sends and the worker reads (UTF-8 bytes of the JSON body). */
export declare const EVAL_PLAN_DELIVERY_MAX_BYTES = 1048576;
/** The largest request body the route accepts. It reads no field: an empty object is all a worker sends. */
export declare const EVAL_PLAN_DELIVERY_REQUEST_MAX_BYTES = 64;
/** The spend grant as delivered: the same fields as `EvalSpendGrant`, each checked. */
export declare const EvalPlanDeliveryGrantSchema: z.ZodObject<{
    company: z.ZodString;
    project: z.ZodString;
    selection: z.ZodString;
    role: z.ZodEnum<{
        owner: "owner";
        admin: "admin";
        maintainer: "maintainer";
    }>;
    inputsDigest: z.ZodString;
    provider: z.ZodLiteral<"customer">;
    connected: z.ZodBoolean;
    maxCalls: z.ZodNumber;
    maxCostMicros: z.ZodNumber;
}, z.core.$strict>;
/** The cache entry for the plan's own key: the key (so the worker answers only for exactly these parts), the record if one is kept, and the measuring mark's state. */
export declare const EvalPlanDeliveryBaselineSchema: z.ZodObject<{
    key: z.ZodString;
    record: z.ZodNullable<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        standInSetVersion: z.ZodOptional<z.ZodString>;
        measures: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            unit: z.ZodString;
            direction: z.ZodEnum<{
                up_good: "up_good";
                down_good: "down_good";
            }>;
            value: z.ZodNumber;
            spread: z.ZodOptional<z.ZodNumber>;
            count: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            samples: z.ZodArray<z.ZodObject<{
                pass: z.ZodBoolean;
                answer: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        caseCount: z.ZodNumber;
        recordedOn: z.ZodString;
        roundKind: z.ZodEnum<{
            check_unsealed: "check_unsealed";
            check_sealed: "check_sealed";
        }>;
        runnerSchemaVersion: z.ZodNumber;
    }, z.core.$strict>>;
    measurement: z.ZodEnum<{
        unavailable: "unavailable";
        idle: "idle";
        measuring: "measuring";
    }>;
}, z.core.$strict>;
export declare const EvalPlanDeliverySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"ready">;
    plan: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    approval: z.ZodNullable<z.ZodObject<{
        company: z.ZodString;
        project: z.ZodString;
        selection: z.ZodString;
        role: z.ZodEnum<{
            owner: "owner";
            admin: "admin";
            maintainer: "maintainer";
        }>;
        inputsDigest: z.ZodString;
        provider: z.ZodLiteral<"customer">;
        connected: z.ZodBoolean;
        maxCalls: z.ZodNumber;
        maxCostMicros: z.ZodNumber;
    }, z.core.$strict>>;
    baseline: z.ZodNullable<z.ZodObject<{
        key: z.ZodString;
        record: z.ZodNullable<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            standInSetVersion: z.ZodOptional<z.ZodString>;
            measures: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unit: z.ZodString;
                direction: z.ZodEnum<{
                    up_good: "up_good";
                    down_good: "down_good";
                }>;
                value: z.ZodNumber;
                spread: z.ZodOptional<z.ZodNumber>;
                count: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                samples: z.ZodArray<z.ZodObject<{
                    pass: z.ZodBoolean;
                    answer: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            caseCount: z.ZodNumber;
            recordedOn: z.ZodString;
            roundKind: z.ZodEnum<{
                check_unsealed: "check_unsealed";
                check_sealed: "check_sealed";
            }>;
            runnerSchemaVersion: z.ZodNumber;
        }, z.core.$strict>>;
        measurement: z.ZodEnum<{
            unavailable: "unavailable";
            idle: "idle";
            measuring: "measuring";
        }>;
    }, z.core.$strict>>;
    environment: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"saved">;
        repository: z.ZodString;
        digest: z.ZodString;
        environmentKey: z.ZodString;
        testEnvRevision: z.ZodNumber;
        directory: z.ZodString;
        login: z.ZodObject<{
            registry: z.ZodString;
            repository: z.ZodString;
            username: z.ZodEnum<{
                AWS: "AWS";
                "rovara-local": "rovara-local";
            }> | z.ZodLiteral<"AWS">;
            password: z.ZodString;
            expiresAt: z.ZodString;
        }, z.core.$strict>;
        fallbackInstall: z.ZodOptional<z.ZodArray<z.ZodObject<{
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"install">;
        commands: z.ZodArray<z.ZodObject<{
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>], "kind">>;
    standIns: z.ZodOptional<z.ZodObject<{
        version: z.ZodLiteral<1>;
        hosts: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            port: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        writerSet: z.ZodOptional<z.ZodType<import("./standin-writer.js").StandInWriterSet, unknown, z.core.$ZodTypeInternals<import("./standin-writer.js").StandInWriterSet, unknown>>>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"not_available">;
}, z.core.$strict>], "status">;
export type EvalPlanDelivery = z.infer<typeof EvalPlanDeliverySchema>;
export type EvalPlanDeliveryGrant = z.infer<typeof EvalPlanDeliveryGrantSchema>;
