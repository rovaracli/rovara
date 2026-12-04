import { z } from "zod";
export declare const MEASURES_FILE_MAX_BYTES: number;
export declare const MeasuresFileEntrySchema: z.ZodObject<{
    name: z.ZodString;
    unit: z.ZodString;
    direction: z.ZodEnum<{
        up_good: "up_good";
        down_good: "down_good";
    }>;
    value: z.ZodNumber;
    spread: z.ZodOptional<z.ZodNumber>;
    count: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const EvalQuestionSamplesSchema: z.ZodObject<{
    id: z.ZodString;
    samples: z.ZodArray<z.ZodObject<{
        pass: z.ZodBoolean;
        answer: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const EvalQuestionRowsSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    samples: z.ZodArray<z.ZodObject<{
        pass: z.ZodBoolean;
        answer: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>>;
export type EvalQuestionSamples = z.infer<typeof EvalQuestionSamplesSchema>;
export declare const MeasuresFileSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    source: z.ZodDefault<z.ZodLiteral<"project_runner">>;
    eval_set_hash: z.ZodOptional<z.ZodString>;
    questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            pass: z.ZodBoolean;
            answer: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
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
}, z.core.$strict>;
export type MeasuresFile = z.infer<typeof MeasuresFileSchema>;
export type MeasuresFileRead = {
    status: "ok";
    file: MeasuresFile;
} | {
    status: "newer";
} | {
    status: "unreadable";
};
/** Strict for the known version. Future versions are ignored, never interpreted as a successful measurement. */
export declare function readMeasuresFile(input: unknown): MeasuresFileRead;
/** Bounded UTF-8 JSON; JSON.parse creates own keys, and the strict schema never copies unknown keys to an object. */
export declare function readMeasuresFileText(text: string): MeasuresFileRead;
