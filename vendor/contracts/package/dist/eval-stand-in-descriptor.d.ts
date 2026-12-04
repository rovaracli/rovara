import { z } from "zod";
/** The operator's switch: exactly "1" is on; anything else (or unset) is off. */
export declare const EVAL_STAND_INS_VARIABLE = "AGENTX_EVAL_STAND_INS";
export declare const evalStandInsOn: (environment: Readonly<Record<string, string | undefined>>) => boolean;
export declare const EVAL_STAND_IN_DESCRIPTOR_HOSTS_MAX = 16;
export declare const EvalStandInDescriptorSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    hosts: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        port: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    writerSet: z.ZodOptional<z.ZodType<import("./standin-writer.js").StandInWriterSet, unknown, z.core.$ZodTypeInternals<import("./standin-writer.js").StandInWriterSet, unknown>>>;
}, z.core.$strict>;
export type EvalStandInDescriptor = z.infer<typeof EvalStandInDescriptorSchema>;
