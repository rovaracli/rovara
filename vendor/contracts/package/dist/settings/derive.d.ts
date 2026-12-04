/**
 * F1 lane L1a-0 / L1b: the hand-kept lists, derived from the rows. Pure functions of a row list (no CDK, no node), so the CLI, the infrastructure, the broker and the tests all
 * read the same rows:
 *  - OPERATOR_PARAMETERS (the parameters an upgrade keeps at their deployed value, per stack part),
 *  - NAMED_ENVIRONMENT_ONLY_PARAMETERS (the legacy-stack refusal list, from `declaredIn`),
 *  - BROKER_SETTINGS (the broker's packed settings: codes AND order, typed by key),
 *  - the `agentx config` key specs, and the docs table of them.
 * Each equals the literal it replaced, except where L1a-1 deliberately corrected it: tests/contract/settings-install-golden.test.ts and settings-config-golden.test.ts hold them to
 * copies of the old literals and state every difference.
 */
import type { StackPart } from "../environments.js";
import type { ConfigKeyInfo, PackedSetting, SettingRow, SettingType } from "./types.js";
/** Per stack part, the parameters an upgrade keeps, in their list order. */
export declare function operatorParametersFromRows(rows: readonly SettingRow[]): Record<StackPart, string[]>;
/**
 * The parameters only named environments declare, for the legacy-stack refusal in parameter-update.ts: a `config set` of one of these on a legacy stack says the setting exists only in
 * environments installed with agentx init. DERIVED from `declaredIn` (L1a-1; the hand-kept list it replaces named 18 parameters every legacy template also declares, so the refusal
 * never fired for them, and omitted the ones that really are named-only). In row order, each name once.
 */
export declare function namedEnvironmentOnlyFromRows(rows: readonly SettingRow[]): string[];
/** What a broker setting is, as broker-environment.ts reads it (the typed spec carries the literal code and variable). */
export type BrokerSettingFor<P extends PackedSetting> = {
    readonly code: P["code"];
    readonly variable: P["variable"];
} & (P extends {
    readonly httpsOrigin: true;
} ? {
    readonly httpsOrigin: true;
} : unknown) & (P extends {
    readonly switchFlag: true;
} ? {
    readonly switchFlag: true;
} : unknown);
type PackedOfRow<R> = R extends {
    readonly install: {
        readonly packed: infer P extends PackedSetting;
    };
} ? P : never;
export type BrokerSettingsOf<Rows extends readonly SettingRow[]> = {
    readonly [P in PackedOfRow<Rows[number]> as P["key"]]: BrokerSettingFor<P>;
};
/** The broker's packed settings by key, in `packed.order`, with only the fields the spec has (a spec with no `httpsOrigin` has no such key). */
export declare function brokerSettingsFromRows<const Rows extends readonly SettingRow[]>(rows: Rows): BrokerSettingsOf<Rows>;
/** A config key's target with the row's own stack parameter filled in: the shape `agentx config` uses (ConfigTarget in packages/cli/src/config/keys.ts). */
export type ResolvedConfigTarget = {
    kind: "stack-parameter";
    part: StackPart;
    parameter: string;
    also?: ReadonlyArray<{
        part: StackPart;
        parameter: string;
    }>;
} | {
    kind: "settings";
    field: "alertAddress";
} | {
    kind: "control-plane-setting";
    field: "perPerson" | "perOrganization";
    installDefault: {
        part: StackPart;
        parameter: string;
    };
} | {
    kind: "chatgpt-setting";
    field: "enabled" | "preferredModel";
};
export interface ConfigKeySpec extends Omit<ConfigKeyInfo, "target" | "order"> {
    target: ResolvedConfigTarget;
}
/** Every `agentx config` key, in `config list` order. */
export declare function configKeySpecsFromRows(rows: readonly SettingRow[]): ConfigKeySpec[];
/** docs/day-two.md's table of the config keys, one line each, as the guide prints it. */
export declare function configDocsTable(rows: readonly SettingRow[]): string[];
/**
 * The setting type a CloudFormation parameter's declaration implies (Number with Min/MaxValue is an int; AllowedValues a choice; anything else text with its length and pattern).
 * The synth test holds each install row's type to this, so the rows cannot drift from the template.
 */
export declare function settingTypeOfTemplateParameter(definition: {
    Type?: string;
    AllowedValues?: readonly unknown[];
    MinValue?: number;
    MaxValue?: number;
    MaxLength?: number;
    AllowedPattern?: string;
} | undefined): SettingType;
export {};
