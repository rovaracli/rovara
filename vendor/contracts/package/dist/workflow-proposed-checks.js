import { z } from "zod";
import { WORKFLOW_PROPOSED_CHECKS_MAX, WorkflowCheckProposalSchema } from "./task-workflow.js";
import {} from "./task-workflow-node.js";
import { WORKFLOW_PROPOSED_CHECK_DEFAULT_TIMEOUT_SECONDS, WorkflowBuiltinCheckInputSchema, WorkflowCheckExpectOnBaseSchema, WorkflowProposedCheckInputSchema as ProposedCheckInputSchema, builtinFileCheckCommand, hasControlCharacter, } from "./workflow-check-input.js";
export { WORKFLOW_BUILTIN_CHECK_KINDS, WORKFLOW_BUILTIN_CHECK_TEXT_MAX, WORKFLOW_FEEDBACK_CHECK_COMMAND_MAX, WORKFLOW_PROPOSED_CHECK_DEFAULT_TIMEOUT_SECONDS, WorkflowBuiltinCheckInputSchema, WorkflowCheckExpectOnBaseSchema, WorkflowProposedCheckInputSchema, builtinFileCheckCommand, builtinFileCheckOf, feedbackReplacementCheckProblem, hasControlCharacter, proposedCheckExecutableAllowed, proposedCheckProblem, } from "./workflow-check-input.js";
/** The note shown when a plan's `agentx-checks` block is malformed or over a limit. */
export const WORKFLOW_PROPOSED_CHECKS_UNREADABLE = "AgentX could not read the proposed checks";
const CHECKS_INFO_STRING = "agentx-checks";
/** The most claims one check may name in `proves`; matches the most claims a plan document holds. */
const PROVES_MAX = 50;
const ProvesSchema = z.array(z.string().min(1).max(60)).max(PROVES_MAX);
const ProposedChecksBlockSchema = z.object({
    checks: z.array(ProposedCheckInputSchema).max(WORKFLOW_PROPOSED_CHECKS_MAX),
    none_reason: z.string().trim().max(300).nullable().optional(),
}).strict();
/** A plan document's check: a command, or a built-in file check; either one says which claims it proves and may predict its result on the unchanged code. */
export const PlanCheckExtras = { proves: ProvesSchema, expectOnBase: WorkflowCheckExpectOnBaseSchema.optional() };
const ProposedChecksWithProvesBlockSchema = z.object({
    checks: z.array(z.union([ProposedCheckInputSchema.extend(PlanCheckExtras).strict(), WorkflowBuiltinCheckInputSchema.extend(PlanCheckExtras).strict()])).max(WORKFLOW_PROPOSED_CHECKS_MAX),
    none_reason: z.string().trim().max(300).nullable().optional(),
}).strict();
const NOT_CHANGING_REFERENCE = /^nc([1-9][0-9]{0,2})$/;
/** The 1-based position a `proves` entry `nc<N>` names in a plan's Not changing list; undefined for anything else. */
export function notChangingReference(id) {
    const match = NOT_CHANGING_REFERENCE.exec(id);
    return match === null ? undefined : Number(match[1]);
}
/** True when `id` names one of the first `count` Not changing entries (`nc1` ... `nc<count>`). */
export function isNotChangingReference(id, count) {
    const position = notChangingReference(id);
    return position !== undefined && position <= count;
}
/**
 * Plain-English problems with line breaks and other control characters in a raw `checks` object (as the planner wrote
 * it), so the worker's format retry can name them. Anything that is not the expected shape is left for the schema.
 */
export function proposedCheckTextIssues(rawChecks) {
    const list = typeof rawChecks === "object" && rawChecks !== null ? rawChecks.checks : undefined;
    if (!Array.isArray(list))
        return [];
    const issues = [];
    for (const entry of list) {
        if (typeof entry !== "object" || entry === null)
            continue;
        const { label, args, text, path } = entry;
        // Control characters are shown as spaces: the problem is that they are there, and they would garble the message.
        const shown = typeof label === "string" ? Array.from(label, (char) => (hasControlCharacter(char) ? " " : char)).join("").replace(/\s+/gu, " ").trim().slice(0, 80) : "";
        const name = shown === "" ? "(unnamed)" : shown;
        if (typeof label === "string" && hasControlCharacter(label.trim())) {
            issues.push(`check ${name}: the label may not contain line breaks or control characters`);
        }
        if ([text, path].some((value) => typeof value === "string" && hasControlCharacter(value))) {
            issues.push(`check ${name}: the text and the file path of a file check may not contain line breaks or control characters`);
        }
        if (Array.isArray(args) && args.some((arg) => typeof arg === "string" && hasControlCharacter(arg))) {
            issues.push(`check ${name}: arguments may not contain line breaks or control characters; write \\n as a two-character escape inside your script if you need it`);
        }
    }
    return issues;
}
/** The content of the text's last fenced block whose info string is exactly `infoString`; null for an unclosed one. */
export function lastFencedBlock(text, infoString) {
    let found;
    let open;
    for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
        const trimmed = line.trimEnd();
        if (open === undefined) {
            if (trimmed.startsWith("```"))
                open = { info: trimmed.slice(3).trim(), lines: [] };
        }
        else if (trimmed === "```") {
            if (open.info === infoString)
                found = open.lines.join("\n");
            open = undefined;
        }
        else {
            open.lines.push(line);
        }
    }
    if (open?.info === infoString)
        found = null;
    return found;
}
/** The text with the content of its last fenced block whose info string is `infoString` replaced; unchanged when there is none or it is not closed. */
export function replaceLastFencedBlock(text, infoString, content) {
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    let open;
    let found;
    for (const [index, line] of lines.entries()) {
        const trimmed = line.trimEnd();
        if (open === undefined) {
            if (trimmed.startsWith("```"))
                open = { info: trimmed.slice(3).trim(), first: index + 1 };
        }
        else if (trimmed === "```") {
            if (open.info === infoString)
                found = { first: open.first, end: index };
            open = undefined;
        }
    }
    if (found === undefined)
        return text;
    return [...lines.slice(0, found.first), content, ...lines.slice(found.end)].join("\n");
}
function sameCommand(a, b) {
    return a.cwd === b.cwd && a.executable === b.executable && a.args.length === b.args.length && a.args.every((arg, index) => arg === b.args[index]);
}
/** The most checks one task may run: the worker's readiness list holds at most this many. */
const TASK_CHECKS_MAX = 64;
export function extractProposedChecks(json, input) {
    const withProves = "allowProves" in input;
    const unreadable = { proposed: [], proposalNote: WORKFLOW_PROPOSED_CHECKS_UNREADABLE, ...(withProves ? { proves: {} } : {}) };
    const parsed = (withProves ? ProposedChecksWithProvesBlockSchema : ProposedChecksBlockSchema).safeParse(json);
    if (!parsed.success)
        return unreadable;
    const checks = parsed.data.checks;
    const insideRepository = (cwd) => input.repositoryPaths.some((path) => cwd === path || cwd.startsWith(`${path}/`));
    if (checks.some((check) => !insideRepository(check.cwd)))
        return unreadable;
    if (withProves && checks.some((check) => (check.proves ?? []).some((id) => !input.claimIds.has(id) && !isNotChangingReference(id, input.notChangingCount ?? 0))))
        return unreadable;
    const entries = checks.map((check) => {
        const run = "kind" in check ? builtinFileCheckCommand(check) : { cwd: check.cwd, executable: check.executable, args: check.args };
        return { label: check.label, proves: check.proves ?? [], expectOnBase: check.expectOnBase,
            command: { ...run, timeoutSeconds: check.timeoutSeconds ?? WORKFLOW_PROPOSED_CHECK_DEFAULT_TIMEOUT_SECONDS } };
    });
    const kept = [];
    for (const entry of entries) {
        if (input.required.some((required) => sameCommand(required.command, entry.command)))
            continue;
        const earlier = kept.find((other) => sameCommand(other.command, entry.command));
        if (earlier === undefined)
            kept.push(entry);
        else {
            earlier.proves = [...new Set([...earlier.proves, ...entry.proves])];
            earlier.expectOnBase ??= entry.expectOnBase;
        }
    }
    const proposed = kept.map((check, index) => ({ id: `proposed-${index + 1}`, label: check.label, command: check.command }));
    if (proposed.length > Math.min(WORKFLOW_PROPOSED_CHECKS_MAX, TASK_CHECKS_MAX - input.required.length - (input.optionalCount ?? 0)))
        return unreadable;
    const noneReason = parsed.data.none_reason ?? "";
    const result = WorkflowCheckProposalSchema.safeParse({ proposed, ...(noneReason === "" ? {} : { noneReason }) });
    if (!result.success)
        return unreadable;
    if (!withProves)
        return result.data;
    // The key is left out when the planner predicted nothing, so a plan without predictions stays byte-for-byte what it was.
    const expectOnBase = Object.fromEntries(kept.flatMap((check, index) => (check.expectOnBase === undefined ? [] : [[`proposed-${index + 1}`, check.expectOnBase]])));
    return { ...result.data, proves: Object.fromEntries(kept.map((check, index) => [`proposed-${index + 1}`, check.proves])), ...(Object.keys(expectOnBase).length === 0 ? {} : { expectOnBase }) };
}
/** The checks a coding plan proposes in its last `agentx-checks` block; no block proposes nothing, an unclosed or malformed one is unreadable. */
export function parseProposedChecks(plan, input) {
    const block = lastFencedBlock(plan, CHECKS_INFO_STRING);
    if (block === undefined)
        return { proposed: [] };
    if (block === null)
        return { proposed: [], proposalNote: WORKFLOW_PROPOSED_CHECKS_UNREADABLE };
    let json;
    try {
        json = JSON.parse(block);
    }
    catch {
        return { proposed: [], proposalNote: WORKFLOW_PROPOSED_CHECKS_UNREADABLE };
    }
    return extractProposedChecks(json, input);
}
