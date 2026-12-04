import { z } from "zod";
/** One entry. `kind`: step, decision, status, message, fix or error; `step` names the pipeline step it belongs to; `links` point at the step, files, commands or screenshots it touched. `text` is fixed words, never raw error text. */
export declare const TimelineEntryWireSchema: z.ZodObject<{
    at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    step: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    by: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    links: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
export declare const TaskTimelineReadSchema: z.ZodObject<{
    timeline: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        taskId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        entries: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            step: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            by: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            links: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>>;
        autoFix: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            used: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        }, z.core.$loose>>>;
        more: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskTimelineRead = z.infer<typeof TaskTimelineReadSchema>;
export declare const TASK_TIMELINE_EXAMPLE: {
    readonly timeline: {
        readonly taskId: "11111111-1111-4111-8111-111111111111";
        readonly entries: readonly [{
            readonly at: "2026-11-15T10:00:00.000Z";
            readonly kind: "status";
            readonly text: "Task started";
            readonly by: "Maya";
        }, {
            readonly at: "2026-11-15T10:12:00.000Z";
            readonly kind: "step";
            readonly step: "coding";
            readonly text: "Coding finished";
            readonly by: "Rovara";
            readonly links: readonly [{
                readonly kind: "step";
                readonly id: "coding";
            }];
        }];
        readonly autoFix: {
            readonly used: 1;
            readonly max: 6;
        };
        readonly more: false;
    };
};
