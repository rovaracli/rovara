import { type ActionPolicy } from "./action-policy-node.js";
import type { AgentConnectorType } from "./agent-recipe-node.js";
import type { ToolHints } from "./connectors-node.js";
/**
 * AgentX's own, vendor-neutral classes (spec 014 D1). A read and a create run; a change runs only
 * when the classifier finds the member asked for it; a destructive action always asks.
 */
export type ActionClass = "read" | "create" | "change" | "destructive";
/** What the gate knows about a connector tool, from its catalog. In-house tools have none. */
export interface ToolFacts {
    connector: string;
    upstreamName: string;
    access: "read" | "write";
    hints?: ToolHints | undefined;
    /**
     * The connector's item argument paths this tool's schema offers (part 1), such as `id` or
     * `tasks[].task`: empty when it offers none, absent when the connector declares none.
     */
    itemArguments?: readonly string[] | undefined;
    /**
     * Task 20b: what a tracker's or connector's schema says about labels, for the broker's write classification. Task 19's `resolveToolGrants` fills them.
     * The tool argument (a path such as `labels` or `fields.labels`) that takes label names: Rovara adds its own `rovara` label there on a tracker create.
     */
    labelArgument?: string | undefined;
    /** How `labelArgument` holds its labels when the call leaves it out: a list (the default) or one comma-separated string. */
    labelArgumentShape?: "array" | "comma_list" | undefined;
    /** Arguments that take label ids (beyond `labelIds`, `addedLabelIds` and `addLabels`, which are always read as ids), resolved to names through the connector's label list. */
    labelIdArguments?: readonly string[] | undefined;
    /** The read tool of an MCP connector that lists its labels (`id` to `name`), for `labelIdArguments`. */
    labelListTool?: string | undefined;
    /**
     * Arguments that are not content: a path, a URL, an enum choice. They are not scanned for commands or mentions and are left as given when
     * mentions are stripped. A URL here still counts as an outward send, and an enum choice is still content of a change. Never a free-text field:
     * `nonTextFactProblems` (broker) refuses `title`, `body`, `text`, `description`, `comment`, `message` and `summary`, and the classifier ignores such an entry.
     */
    nonTextArguments?: readonly string[] | undefined;
    /**
     * The arguments that scope an item reference, such as GitHub's `owner` and `repo`: the same number in another repository is another item. They key
     * the items a run created (`<connector>#<scope>#<value>`), are not read as an assignee, and are exempt from the safe-change check. A `github`
     * tool that declares none gets no own-item exemption.
     */
    itemScopeArguments?: readonly string[] | undefined;
    /**
     * Whether `labelArgument` and the label id arguments replace the item's whole label set (GitHub's `labels`) rather than add to it. Replacing the set
     * on an item the run did not create is consequential. Absent: GitHub replaces, every other connector adds.
     */
    labelsReplace?: boolean | undefined;
    /** The paths in a create's result that name the new item (Linear `identifier`, GitHub `number`), besides `itemArguments`, so a later change to it is the run's own. */
    resultItemArguments?: readonly string[] | undefined;
}
/**
 * The write classes of an agent's connector call (Plan 3, Task 20b). `read` runs; `safe` runs; `consequential` waits for a person; `merge` waits
 * for a person and is never lowered by anything.
 */
export type WriteClass = "read" | "safe" | "consequential" | "merge";
/**
 * A connector tool an agent is granted for a run (Task 19's `resolveToolGrants` builds it). `access` is what the project approved the tool for;
 * `facts` is what the classifier knows about it.
 */
export interface GrantedTool {
    /** The project's name for the connector. */
    connector: string;
    type: AgentConnectorType;
    upstreamName: string;
    /** The name the model sees. */
    presentedName: string;
    access: "read" | "write";
    facts: ToolFacts;
}
/** A decision the rules or the built-in defaults reached without the classifier. */
export interface SettledAction {
    outcome: "allow" | "ask" | "deny";
    source: "rule" | "default";
    /** Why it asks or runs. "yes to all" never skips admin, destructive, bulk or hint asks. */
    kind: "admin" | "destructive" | "bulk" | "hint" | "read" | "create" | "allowed";
    reason: string;
    /** The 1-based rule number, for a rule decision. */
    rule?: number;
}
export interface PolicyEvaluation {
    actionClass: ActionClass;
    /** The 1-based number of the treatAs rule that set the class, if any. */
    classRule?: number;
    settled?: SettledAction;
}
/** A write touching more items than this asks (FR-015). */
export declare const BULK_ITEM_LIMIT = 5;
/** Words that end or undo something. One of them as a word of the tool's name makes the call destructive. */
export declare const DESTRUCTIVE_WORDS: ReadonlySet<string>;
/** Arguments that move an item through its lifecycle. A call that sets one is destructive. `completed` closes a task in some trackers (R19). */
export declare const LIFECYCLE_KEYS: ReadonlySet<string>;
/**
 * The words of a tool name, lowercased: split at underscores, hyphens, lower-to-upper case changes,
 * the end of a capital run (`XMLDelete`, `DELETEItem`) and letter-digit joins (`delete2`, `v2delete`).
 */
export declare function nameWords(name: string): string[];
/**
 * Why a call is destructive, or undefined: a destructive word (or a simple inflection of one) in the
 * tool's name, or a lifecycle key it sets. `itemArguments` as in ToolFacts: undefined searches deeply.
 */
export declare function destructiveSignal(toolName: string, args: Record<string, unknown>, itemArguments?: readonly string[]): string | undefined;
/** The existing items a call names, as `path=value` (several values joined by commas), when the connector declares how. */
export declare function itemReference(facts: ToolFacts | undefined, args: Record<string, unknown>): string | undefined;
/**
 * The class before any rule (spec 014 D1).
 * - A connector tool approved for reading is a read, unless the vendor says it writes or destroys.
 * - A destructive word in its name, or a lifecycle key it sets, makes it destructive.
 * - It is a change when any of its item argument paths names a present item (a name, `a.b` or
 *   `a[].b`, R19), and a create when none does. When the connector declares no item arguments, it
 *   is a change.
 * - In-house tools are classified here in code: agentx_submit_task is a change only while the
 *   thread has no prepared compute (D5); the other task tools read; publishing is a change; closing,
 *   replacing or reverting a pull request is destructive. Any other unknown tool is a change unless
 *   its name says it destroys. Without a worker (the gate passes a prepared one when the host says
 *   the thread's compute is prepared), agentx_submit_task and agentx_follow_up fail closed as a change.
 * - Arguments that are not a plain object make any call but a read-approved tool a change, so the
 *   classifier decides (fail closed).
 */
export declare function baseClass(name: string, facts: ToolFacts | undefined, args: Record<string, unknown>, worker?: {
    prepared(): boolean;
}): ActionClass;
/** The number of items a call touches: the length of its longest array, looking at most two levels into the arguments. */
export declare function itemCount(value: unknown, depth?: number): number;
/**
 * The 1-based numbers of the project's rules that match a call (by tool pattern, connector and `whenArguments`), whatever they decide. The write
 * classifier (Task 20b) reads them to refuse on a deny, to raise on an ask, and to list the rules it ignores.
 */
export declare function matchingPolicyRules(input: {
    name: string;
    facts?: ToolFacts | undefined;
    args: Record<string, unknown>;
    policy?: ActionPolicy | undefined;
}): number[];
/**
 * Classifies a call and settles it by rules, then by the built-in defaults. treatAs rules apply in
 * the order listed, the first match winning. Outcome rules apply deny, then ask, then allow,
 * whatever their order. A destructive or bulk call is allowed or reclassified only by a rule naming
 * its exact tool (no `*`); a wildcard deny or ask still applies to it. Undefined `settled` means
 * the classifier decides.
 */
export declare function evaluatePolicy(input: {
    name: string;
    args: Record<string, unknown>;
    facts?: ToolFacts | undefined;
    policy?: ActionPolicy | undefined;
    worker?: {
        prepared(): boolean;
    } | undefined;
}): PolicyEvaluation;
/** Text safe inside a Slack message: one line, no backticks, and no mentions or links it could smuggle in. */
export declare function slackSafe(text: string, limit: number): string;
/**
 * #215: what a blocked call will do, in plain words, for the member's confirmation. It never shows
 * a tool's name or a count of characters: coding work shows its prompt (shortened when long), pull
 * request work says what happens to which pull request, and a connector's action reads as
 * "Use <connector> to <action in words>" with its arguments' values. One Slack-safe line.
 */
export declare function describeAction(tool: string, args: Record<string, unknown>): string;
/**
 * Name and argument lists the broker's write classification uses (Task 20b). Keys compare like
 * LIFECYCLE_KEYS: case and `_`/`-` separators ignored. Name lists hold the words of a tool name, as
 * nameWords splits them.
 */
export declare const SAFE_CHANGE_KEYS: readonly string[];
export declare const CONSEQUENTIAL_KEYS: readonly string[];
export declare const CONSEQUENTIAL_VALUES: Readonly<Record<string, readonly string[]>>;
export declare const READ_VERBS: readonly string[];
/** Base forms only, so the filter words `closed`, `merged` and `deleted` are not write verbs. */
export declare const WRITE_VERBS: readonly string[];
export declare const OUTWARD_WORDS: readonly string[];
export declare const OUTWARD_KEYS: readonly string[];
export declare const TRACKER_ITEM_WORDS: readonly string[];
export declare const ROVARA_LABEL = "rovara";
