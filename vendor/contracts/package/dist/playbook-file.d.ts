import { z } from "zod";
/** Where the file lives in the repository. */
export declare const PLAYBOOK_FILE_PATH = ".rovara/playbook.yaml";
export declare const PLAYBOOK_FILE_VERSION = 1;
/** A file bigger than this is refused unread. */
export declare const PLAYBOOK_FILE_MAX_BYTES = 65536;
/** The most characters one rule text (the project-wide rules, or one stage's instructions) can have. */
export declare const PLAYBOOK_RULE_TEXT_MAX = 4000;
/** The most separate lines a list form of a text can have. */
export declare const PLAYBOOK_RULE_LINES_MAX = 100;
/** The stages whose instructions the file may write. The other two stages of Rovara Code read no rules: see `PLAYBOOK_UNUSED_STAGES`. */
export declare const PLAYBOOK_STAGE_IDS: readonly ["plan", "plan_critic", "build", "review"];
export type PlaybookStageId = (typeof PLAYBOOK_STAGE_IDS)[number];
/** The stages that read no rules yet: a file that writes any is refused (`HOW_WE_WORK_UNUSED_STAGE_NOTE`). */
export declare const PLAYBOOK_UNUSED_STAGES: readonly ["check", "pull_request"];
/** A text may be one block (usually a YAML block scalar) or a list of lines; a list is joined with newlines. */
declare const TextSchema: z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>;
export type PlaybookText = z.infer<typeof TextSchema>;
export declare const PlaybookFileSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    process: z.ZodOptional<z.ZodLiteral<"builtin">>;
    rules: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
    stages: z.ZodOptional<z.ZodObject<{
        plan: z.ZodOptional<z.ZodObject<{
            instructions: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
        }, z.core.$strict>>;
        plan_critic: z.ZodOptional<z.ZodObject<{
            instructions: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
        }, z.core.$strict>>;
        build: z.ZodOptional<z.ZodObject<{
            instructions: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
        }, z.core.$strict>>;
        review: z.ZodOptional<z.ZodObject<{
            instructions: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    designReview: z.ZodOptional<z.ZodObject<{
        mode: z.ZodEnum<{
            never: "never";
            auto: "auto";
            always: "always";
        }>;
        tier: z.ZodEnum<{
            standard: "standard";
            light: "light";
            thorough: "thorough";
        }>;
        allowSkip: z.ZodBoolean;
        capUsdPerTask: z.ZodNumber;
        highRiskApprover: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"maintainers">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"people">;
            memberIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"group">;
            groupId: z.ZodString;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PlaybookFile = z.infer<typeof PlaybookFileSchema>;
/** One thing wrong with a file, as a person reads it. `path` is where in the file; the message never quotes the file. */
export interface PlaybookProblem {
    path: string;
    message: string;
}
export type PlaybookParse = {
    ok: true;
    file: PlaybookFile;
} | {
    ok: false;
    problems: PlaybookProblem[];
};
/** What a file with nothing in it means: no rules, no setting. */
export declare const EMPTY_PLAYBOOK_FILE: PlaybookFile;
/** What `rovara playbook init` writes: every section present and commented, nothing switched on. */
export declare const PLAYBOOK_FILE_TEMPLATE = "# How we work in this project (Rovara Code).\n# Reviewed in a pull request like any other file. Rovara reads it from the repository's default branch.\nversion: 1\n\n# Rules for the whole process. The planner and the builder are told them; the plan check and the review are not.\n# rules: |\n#   Every change adds or updates a test.\n\n# Rules for one stage. The stages are plan, plan_critic (the plan check), build and review.\n# stages:\n#   plan:\n#     instructions: |\n#       Name every file the change touches.\n#   build:\n#     instructions: |\n#       Run the repository's own test command before you finish.\n\n# Design review before the plan. Without this section it is off. Maintainers approve a high-risk design.\n# designReview:\n#   mode: auto          # auto, always or never\n#   tier: standard      # light, standard or thorough\n#   allowSkip: true\n#   capUsdPerTask: 15\n#   highRiskApprover: { kind: maintainers }\n";
export {};
