import { z } from "zod";
/** The most characters the one-screen text holds. */
export declare const PLAN_ONE_SCREEN_MAX_CHARS = 1500;
/** The most claims, files and risks the one-screen plan lists. */
export declare const PLAN_ONE_SCREEN_APPROACH_MAX = 5;
export declare const PLAN_ONE_SCREEN_FILES_MAX = 8;
export declare const PLAN_ONE_SCREEN_RISKS_MAX = 3;
/** The most "Not in this plan" lines the one-screen plan lists: the plan document holds at most this many, so none is left off. */
export declare const PLAN_ONE_SCREEN_NOT_IN_PLAN_MAX = 5;
/** How a top claim will be proved, in fixed words. `not_planned` means no check in the plan names the claim. */
export declare const PLAN_ONE_SCREEN_PROOF_KINDS: readonly ["test", "api", "browser", "check", "not_planned"];
export type PlanOneScreenProofKind = (typeof PLAN_ONE_SCREEN_PROOF_KINDS)[number];
export declare const PlanOneScreenSchema: z.ZodObject<{
    problem: z.ZodString;
    approach: z.ZodArray<z.ZodString>;
    files: z.ZodArray<z.ZodString>;
    filesMore: z.ZodNumber;
    risks: z.ZodArray<z.ZodString>;
    notInPlan: z.ZodOptional<z.ZodArray<z.ZodString>>;
    cost: z.ZodOptional<z.ZodString>;
    proof: z.ZodArray<z.ZodObject<{
        claim: z.ZodString;
        how: z.ZodEnum<{
            check: "check";
            api: "api";
            test: "test";
            browser: "browser";
            not_planned: "not_planned";
        }>;
    }, z.core.$strict>>;
    characters: z.ZodNumber;
    fullCharacters: z.ZodNumber;
    tooBig: z.ZodBoolean;
}, z.core.$strict>;
export type PlanOneScreen = z.infer<typeof PlanOneScreenSchema>;
export declare const PLAN_PROOF_WORDS: Record<PlanOneScreenProofKind, string>;
/** What a plan too big for one screen says to the owner. */
export declare const planTooBigSentence: (characters: number) => string;
