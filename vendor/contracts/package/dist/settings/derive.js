import { STACK_PARTS } from "../environments.js";
function byPosition(entries) {
    return [...entries].sort((a, b) => a.position - b.position).map((entry) => entry.value);
}
/** The kept parameters of one stack, with their list positions: a row's position applies to its own stack and to every stack its value is copied to. */
function keptOnPart(rows, part) {
    return rows.flatMap((row) => {
        const install = row.install;
        if (install?.kept === undefined || install.parameter === undefined)
            return [];
        const onThisPart = [{ part: install.part, parameter: install.parameter }, ...(install.also ?? [])].filter((each) => each.part === part);
        return onThisPart.map((each) => ({ position: install.kept, value: each.parameter }));
    });
}
/** Per stack part, the parameters an upgrade keeps, in their list order. */
export function operatorParametersFromRows(rows) {
    return Object.fromEntries(STACK_PARTS.map((part) => [part, byPosition(keptOnPart(rows, part))]));
}
/** The stack parts the legacy deployment has: it predates the access and identity stacks, so a parameter of those two can never be missing from a legacy stack. */
const LEGACY_STACK_PARTS = ["foundation", "runtime", "control-plane", "slack"];
/**
 * The parameters only named environments declare, for the legacy-stack refusal in parameter-update.ts: a `config set` of one of these on a legacy stack says the setting exists only in
 * environments installed with agentx init. DERIVED from `declaredIn` (L1a-1; the hand-kept list it replaces named 18 parameters every legacy template also declares, so the refusal
 * never fired for them, and omitted the ones that really are named-only). In row order, each name once.
 */
export function namedEnvironmentOnlyFromRows(rows) {
    // The refusal is by name, so a name some other legacy-capable stack's row says the legacy layout declares (PublicApiUrl: the legacy control plane has it, the legacy foundation does not) is not named-only.
    const declaredByLegacy = new Set(rows.flatMap((row) => (row.install?.parameter !== undefined && (row.install.declaredIn === "both" || row.install.declaredIn === "legacy") && LEGACY_STACK_PARTS.includes(row.install.part) ? [row.install.parameter] : [])));
    const names = [];
    for (const row of rows) {
        const install = row.install;
        if (install?.declaredIn !== "named" || install.parameter === undefined || !LEGACY_STACK_PARTS.includes(install.part) || declaredByLegacy.has(install.parameter))
            continue;
        if (!names.includes(install.parameter))
            names.push(install.parameter);
    }
    return names;
}
/** The broker's packed settings by key, in `packed.order`, with only the fields the spec has (a spec with no `httpsOrigin` has no such key). */
export function brokerSettingsFromRows(rows) {
    const packed = rows.flatMap((row) => (row.install?.packed === undefined ? [] : [row.install.packed]));
    const entries = [...packed].sort((a, b) => a.order - b.order).map((each) => [each.key, {
            code: each.code,
            variable: each.variable,
            ...(each.httpsOrigin === undefined ? {} : { httpsOrigin: each.httpsOrigin }),
            ...(each.switchFlag === undefined ? {} : { switchFlag: each.switchFlag }),
        }]);
    return Object.fromEntries(entries);
}
function resolveTarget(row, target) {
    if (target.kind === "settings" || target.kind === "chatgpt-setting")
        return target;
    const install = row.install;
    if (install?.parameter === undefined)
        throw new Error(`config key ${row.configKey?.key ?? row.key} names a stack parameter its row does not have`);
    if (target.kind === "control-plane-setting")
        return { kind: "control-plane-setting", field: target.field, installDefault: { part: install.part, parameter: install.parameter } };
    return { kind: "stack-parameter", part: install.part, parameter: install.parameter, ...(install.also === undefined ? {} : { also: install.also.map((each) => ({ part: each.part, parameter: each.parameter })) }) };
}
/** Every `agentx config` key, in `config list` order. */
export function configKeySpecsFromRows(rows) {
    const entries = [];
    for (const row of rows) {
        if (row.configKey === undefined)
            continue;
        const { order, target, ...rest } = row.configKey;
        entries.push({ position: order, value: { ...rest, target: resolveTarget(row, target) } });
    }
    return byPosition(entries);
}
/** docs/day-two.md's table of the config keys, one line each, as the guide prints it. */
export function configDocsTable(rows) {
    const lines = ["| Key | Where it lives | Default | Notes |", "|---|---|---|---|"];
    for (const spec of [...configKeySpecsFromRows(rows)].sort((a, b) => a.docs.order - b.docs.order))
        lines.push(`| \`${spec.key}\` | ${spec.docs.where} | ${spec.docs.default} | ${spec.docs.notes} |`);
    return lines;
}
/**
 * The setting type a CloudFormation parameter's declaration implies (Number with Min/MaxValue is an int; AllowedValues a choice; anything else text with its length and pattern).
 * The synth test holds each install row's type to this, so the rows cannot drift from the template.
 */
export function settingTypeOfTemplateParameter(definition) {
    if (definition === undefined)
        return { kind: "text" };
    if (definition.Type === "Number") {
        return { kind: "int", ...(definition.MinValue === undefined ? {} : { min: definition.MinValue }), ...(definition.MaxValue === undefined ? {} : { max: definition.MaxValue }) };
    }
    if (definition.AllowedValues !== undefined)
        return { kind: "choice", values: definition.AllowedValues.map(String) };
    return { kind: "text", ...(definition.MaxLength === undefined ? {} : { max: definition.MaxLength }), ...(definition.AllowedPattern === undefined ? {} : { pattern: definition.AllowedPattern }) };
}
