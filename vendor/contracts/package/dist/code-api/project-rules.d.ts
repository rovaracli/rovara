import { z } from "zod";
/** At most 12 rules a project, 4,000 characters each (the file's own limit for one text), and the rules of one stage together at most 8,192 bytes as a step is told them (a step reads them as one text). */
export declare const PROJECT_RULE_LIMITS: {
    readonly maxRules: 12;
    readonly maxRuleCharacters: 4000;
    readonly maxScopeBytes: 8192;
};
/** The stages a rule may be written for; the other stages of Rovara Code read no project rules. */
export declare const PROJECT_RULE_STAGES: readonly ["plan", "plan_critic", "build", "review"];
export type ProjectRuleStage = (typeof PROJECT_RULE_STAGES)[number];
/** A repository's name in the project (the name every repository of a project goes by, as the Environment's `{repo}`). */
export declare const PROJECT_RULE_REPO: RegExp;
/** One rule as a client reads it. */
export declare const ProjectRuleSchema: z.ZodObject<{
    id: z.ZodString;
    text: z.ZodString;
    stage: z.ZodOptional<z.ZodEnum<{
        plan: "plan";
        plan_critic: "plan_critic";
        build: "build";
        review: "review";
    }>>;
    repo: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type ProjectRule = z.infer<typeof ProjectRuleSchema>;
/** `GET` and an applied `PUT` of a project's rules kept in the app. `version` 0: nothing is saved yet. These are IN ADDITION to the rules of the repository's own file, which are never changed here. */
export declare const ProjectRulesViewSchema: z.ZodObject<{
    version: z.ZodNumber;
    rules: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
        stage: z.ZodOptional<z.ZodEnum<{
            plan: "plan";
            plan_critic: "plan_critic";
            build: "build";
            review: "review";
        }>>;
        repo: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    updatedAt: z.ZodOptional<z.ZodString>;
    updatedBy: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type ProjectRulesView = z.infer<typeof ProjectRulesViewSchema>;
/** The rules to save, whole (the save replaces the list). A rule with no `id` is given one; a rule with one keeps it. */
export declare const ProjectRulesSaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedVersion: z.ZodNumber;
    rules: z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodString>;
        text: z.ZodString;
        stage: z.ZodOptional<z.ZodEnum<{
            plan: "plan";
            plan_critic: "plan_critic";
            build: "build";
            review: "review";
        }>>;
        repo: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ProjectRulesSaveRequest = z.infer<typeof ProjectRulesSaveRequestSchema>;
export declare const PROJECT_RULES_WORDS: {
    readonly stale: "These rules changed since you opened them. Reload them and try again.";
    readonly notAllowed: "Only the project's administrator or a company owner or admin can change the project's rules.";
    readonly notFound: "Project not found.";
    readonly unknownRepo: "A rule names a repository that is not one of this project's repositories.";
    readonly duplicateId: "Two rules have the same id.";
    readonly tooLong: "A rule is over the size limit.";
    readonly scopeTooLong: "The rules for one stage are over the size limit together.";
    readonly empty: "A rule has no text.";
    readonly unavailable: "The project's rules could not be reached just now; nothing was changed. Try again in a moment.";
    readonly webOnly: "The project's rules are changed on the Rovara website, not from a tool.";
};
export declare const PROJECT_RULES_EXAMPLE: ProjectRulesView;
