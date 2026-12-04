import { z } from "zod";
/** One changed file. `why` entries: `kind` is step, check or finding, `id` names it (a claim id, a check id, a finding reference), `text` says it in plain words. `patch` is cut like the diff read's (30,000 characters). */
export declare const ChangedFileWireSchema: z.ZodObject<{
    path: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    repository: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    additions: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    deletions: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    patch: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    truncated: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    why: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
export declare const TaskChangesReadSchema: z.ZodObject<{
    changes: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        taskId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        source: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        checkedAgainstCodeHost: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        pullRequests: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            repository: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            number: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            url: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        files: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            path: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            repository: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            additions: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            deletions: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            patch: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            truncated: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            why: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>>;
        filesNotListed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskChangesRead = z.infer<typeof TaskChangesReadSchema>;
export declare const TASK_CHANGES_EXAMPLE: {
    readonly changes: {
        readonly taskId: "11111111-1111-4111-8111-111111111111";
        readonly source: "pull_request";
        readonly checkedAgainstCodeHost: true;
        readonly pullRequests: readonly [{
            readonly repository: "demo";
            readonly number: 7;
            readonly url: "https://github.com/example/demo/pull/7";
        }];
        readonly files: readonly [{
            readonly path: "src/health.ts";
            readonly repository: "demo";
            readonly additions: 12;
            readonly deletions: 0;
            readonly patch: "@@ -0,0 +1,12 @@\n+export const health = 1;";
            readonly why: readonly [{
                readonly kind: "step";
                readonly id: "1.1";
                readonly text: "It answers 200 with the version";
            }, {
                readonly kind: "check";
                readonly id: "unit";
                readonly text: "Unit tests";
            }];
        }];
    };
};
