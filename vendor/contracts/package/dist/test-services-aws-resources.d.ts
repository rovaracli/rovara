import { z } from "zod";
/** The most resources one emulator is seeded with (the same as the detectors' cap). */
export declare const TASK_AWS_RESOURCES_MAX = 24;
/** The most queues one topic delivers to. */
export declare const TASK_AWS_TOPIC_QUEUES_MAX = 8;
export declare const TaskAwsResourceSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"topic">;
    name: z.ZodString;
    queues: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"secret">;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"parameter">;
    name: z.ZodString;
    value: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"key">;
    name: z.ZodString;
    alias: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bus">;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"rule">;
    name: z.ZodString;
    bus: z.ZodOptional<z.ZodString>;
    pattern: z.ZodOptional<z.ZodString>;
    schedule: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"table">;
    name: z.ZodString;
    keySchema: z.ZodObject<{
        partitionKey: z.ZodObject<{
            name: z.ZodString;
            type: z.ZodEnum<{
                S: "S";
                N: "N";
                B: "B";
            }>;
        }, z.core.$strict>;
        sortKey: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            type: z.ZodEnum<{
                S: "S";
                N: "N";
                B: "B";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bucket">;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"queue">;
    name: z.ZodString;
}, z.core.$strict>], "kind">;
export type TaskAwsResource = z.infer<typeof TaskAwsResourceSchema>;
/** The resources of one emulator: unique by kind and name, and a table's partition and sort keys are different attributes. */
export declare const TaskAwsResourcesSchema: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"topic">;
    name: z.ZodString;
    queues: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"secret">;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"parameter">;
    name: z.ZodString;
    value: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"key">;
    name: z.ZodString;
    alias: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bus">;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"rule">;
    name: z.ZodString;
    bus: z.ZodOptional<z.ZodString>;
    pattern: z.ZodOptional<z.ZodString>;
    schedule: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"table">;
    name: z.ZodString;
    keySchema: z.ZodObject<{
        partitionKey: z.ZodObject<{
            name: z.ZodString;
            type: z.ZodEnum<{
                S: "S";
                N: "N";
                B: "B";
            }>;
        }, z.core.$strict>;
        sortKey: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            type: z.ZodEnum<{
                S: "S";
                N: "N";
                B: "B";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bucket">;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"queue">;
    name: z.ZodString;
}, z.core.$strict>], "kind">>;
/**
 * The resource kinds Rovara can create from a project's declarations, by service key: the services that have a seed handler. A service of the table that is not here starts empty (its candidate says so). Legacy spellings
 * are read as their keys.
 */
export declare const AWS_SEEDED_KINDS: Readonly<Record<string, readonly TaskAwsResource["kind"][]>>;
export declare function awsSeededKinds(service: string): readonly TaskAwsResource["kind"][];
