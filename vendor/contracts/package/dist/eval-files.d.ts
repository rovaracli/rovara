import { z } from "zod";
/** The worker feature that lists `evalFiles`. A step that carries them is never sent to a worker that does not list it: the copy would run without the file the arm is about. */
export declare const EVAL_FILES_FEATURE: "task.evalFiles.v1";
export declare const EVAL_FILES_LESSONS_PATH: ".rovara/lessons.md";
export declare const EVAL_FILES_MAX_BYTES = 100000;
export declare const EvalFilesPayloadSchema: z.ZodObject<{
    repository: z.ZodString;
    lessonsFile: z.ZodObject<{
        path: z.ZodLiteral<".rovara/lessons.md">;
        content: z.ZodString;
    }, z.core.$strict>;
    pointerLine: z.ZodString;
}, z.core.$strict>;
export type EvalFilesPayload = z.infer<typeof EvalFilesPayloadSchema>;
