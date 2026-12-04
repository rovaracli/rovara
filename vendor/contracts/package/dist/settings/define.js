/**
 * F1 lane L1a-0: the two builders of an install row. They fill what every install row shares (the level, who may change it, the store, the surface, the reader) so a rows file
 * states only what differs, and they keep the literal types of `packed` (the broker's setting key, code and variable) so BROKER_SETTINGS can be typed from the rows.
 */
import { defineRow } from "./row.js";
function storeOf(input) {
    const target = input.configKey?.target;
    if (target === undefined || input.parameter !== undefined)
        return "stack-parameter";
    return target.kind === "settings" ? "ssm-settings" : "control-plane-setting";
}
function surfacesOf(input) {
    return input.configKey === undefined ? ["stack-parameter"] : ["cli-config-set", "stack-parameter"];
}
export function installRow(input) {
    const { key, type, default: defaultValue, words, unit, loosens, failClosed, rollout, configKey, ...install } = input;
    const built = {
        key: key ?? (configKey?.key.includes(".") === true ? configKey.key : `install.${input.part}.${String(input.parameter)}`),
        levels: [{ level: "install", owner: "code" }],
        type,
        default: defaultValue,
        ...(unit === undefined ? {} : { unit }),
        ...(loosens === undefined ? {} : { loosens }),
        who: "install-operator",
        surfaces: surfacesOf(input),
        reader: input.packed === undefined ? "stack" : "broker",
        store: storeOf(input),
        failClosed: failClosed ?? false,
        words,
        audit: configKey !== undefined,
        install: { ...install, ...(input.parameter === undefined ? {} : { parameter: input.parameter }) },
        ...(configKey === undefined ? {} : { configKey }),
        ...(rollout === undefined ? {} : { rollout }),
    };
    return defineRow(built);
}
export function configRow(input) {
    const { configKey } = input;
    return defineRow({
        key: configKey.key,
        levels: [{ level: "install", owner: "code" }],
        type: input.type,
        default: input.default,
        who: "install-operator",
        surfaces: ["cli-config-set"],
        reader: input.reader,
        store: configKey.target.kind === "settings" ? "ssm-settings" : "control-plane-setting",
        failClosed: false,
        words: input.words,
        audit: true,
        configKey,
    });
}
