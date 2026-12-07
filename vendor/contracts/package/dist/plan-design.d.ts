import { z } from "zod";
export declare const PLAN_DESIGN_CHANGES_MAX = 12;
export declare const PLAN_DESIGN_INTERFACES_MAX = 8;
export declare const PLAN_DESIGN_ALTERNATIVES_MAX = 2;
export declare const PLAN_DESIGN_RISKS_MAX = 6;
export declare const PLAN_DESIGN_COVERS_MAX = 30;
/**
 * A file or area as people say it: relative to the repository. A planner that read a file through the file tools names it `repo/<name>/src/x.ts` (or under `/mnt/workspace/`), the workspace's own layout; the prefix is dropped,
 * which names the same file. Text that does not start that way (an area such as "the sign-in screen") is kept as written.
 */
export declare function repositoryRelativeArea(value: string): string;
export declare const PlanDesignSchema: z.ZodObject<{
    approach: z.ZodString;
    changes: z.ZodArray<z.ZodObject<{
        area: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        change: z.ZodString;
        why: z.ZodString;
    }, z.core.$strict>>;
    interfaces: z.ZodOptional<z.ZodArray<z.ZodObject<{
        what: z.ZodString;
        change: z.ZodString;
    }, z.core.$strict>>>;
    alternatives: z.ZodOptional<z.ZodArray<z.ZodObject<{
        option: z.ZodString;
        whyNot: z.ZodString;
    }, z.core.$strict>>>;
    risks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        risk: z.ZodString;
        mitigation: z.ZodString;
    }, z.core.$strict>>>;
    covers: z.ZodArray<z.ZodObject<{
        requirementId: z.ZodString;
        how: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PlanDesign = z.infer<typeof PlanDesignSchema>;
/** The words said when a new design has no `design` member. */
export declare const PLAN_MISSING_DESIGN = "The design must have a `design` member: the approach, the changes (each file or area, what changes and why) and the requirements it covers.";
/** What a prompt that asks for the `design` member says, and the marker the worker looks for to hold the planner's answer to the same rule. */
export declare const PLAN_DESIGN_SENTENCE = "A design must carry a `design` member that is a real design, not the requirements again: the approach in 2 to 5 plain sentences, the changes (each file or area, what changes there and why), and the requirements it covers by number.";
/** Whether a planner's prompt asks for the `design` member. */
export declare const asksForDesignMember: (prompt: string) => boolean;
/** What a new design is missing, in the words to ask for it. Empty for anything but a design that has the member. */
export declare function designMissingParts(plan: {
    design?: PlanDesign | undefined;
}): string[];
/** Problems in how the design ties to the plan: every requirement it covers must be a claim of the plan. */
export declare function designIssues(plan: {
    design?: PlanDesign | undefined;
}, claimIds: ReadonlySet<string>): string[];
/** The `## Design` section of the Markdown copy (what the coding worker and the reviewers read), or nothing for a plan with no design member. */
export declare function planDesignLines(design: PlanDesign | undefined): string[];
