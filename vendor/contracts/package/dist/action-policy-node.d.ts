import { z } from "zod";
import { connectorApprovals } from "./connectors-node.js";
/**
 * The orchestrator's in-house tools, which action policy rules may name. Kept equal to the
 * orchestrator's ORCHESTRATION_TOOL_NAMES by a test, as IN_HOUSE_TOOL_COUNT is.
 */
export declare const IN_HOUSE_TOOL_NAMES: readonly ["agentx_submit_task", "agentx_create_pull_request", "agentx_task_status", "agentx_task_result", "agentx_follow_up", "agentx_manage_pull_request"];
/**
 * One administrator rule. With `connector`, `tool` matches that connector's own tool names
 * (`save_item`); without it, `tool` matches the names the model sees (`tracker__save_item`,
 * `agentx_create_pull_request`). `whenArguments` limits the rule to calls that set one of those
 * arguments. A rule either decides (`outcome`) or reclassifies the action (`treatAs`): a read and a
 * create run, a change goes to the classifier, a destructive action always asks.
 */
export declare const ActionPolicyRuleSchema: z.ZodObject<{
    tool: z.ZodString;
    connector: z.ZodOptional<z.ZodString>;
    whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
    outcome: z.ZodOptional<z.ZodEnum<{
        allow: "allow";
        ask: "ask";
        deny: "deny";
    }>>;
    treatAs: z.ZodOptional<z.ZodEnum<{
        read: "read";
        create: "create";
        change: "change";
        destructive: "destructive";
    }>>;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** A project's additions to the action gate's built-in defaults (feature 014). */
export declare const ActionPolicySchema: z.ZodObject<{
    rules: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        connector: z.ZodOptional<z.ZodString>;
        whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
        outcome: z.ZodOptional<z.ZodEnum<{
            allow: "allow";
            ask: "ask";
            deny: "deny";
        }>>;
        treatAs: z.ZodOptional<z.ZodEnum<{
            read: "read";
            create: "create";
            change: "change";
            destructive: "destructive";
        }>>;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/**
 * Whether a tool name matches a rule's pattern, where `*` is any run of characters and every other
 * character matches itself literally. A linear-time glob match (no regular expression): the
 * segments between `*`s are located with `String.prototype.indexOf` in order, left to right, so an
 * adversarial pattern with many `*` cannot cause catastrophic backtracking, and a name that
 * contains regular-expression metacharacters (`.`, `(`, ...) never changes what it matches.
 */
export declare function toolPatternMatches(pattern: string, name: string): boolean;
type PolicyProject = Parameters<typeof connectorApprovals>[0] & {
    actionPolicy?: ActionPolicy | undefined;
};
/**
 * Registration refuses a rule that can never apply: one that names a connector the project does
 * not configure, or whose pattern matches none of the tools it could govern.
 */
export declare function actionPolicyProblems(project: PolicyProject): string[];
export type ActionPolicyRule = z.infer<typeof ActionPolicyRuleSchema>;
export type ActionPolicy = z.infer<typeof ActionPolicySchema>;
export { ToolPatternSchema } from "./action-policy.js";
