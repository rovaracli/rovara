import type { ConfigKeyInfo, InstallInfo, SettingRollout, SettingRow, SettingType } from "./types.js";
type InstallFields = Omit<InstallInfo, "parameter"> & {
    readonly parameter?: string;
};
/** A row for a stack parameter (and/or a literal the stack writes) of an environment's stacks. */
export interface InstallRowInput extends InstallFields {
    /** Defaults to the config key when the row has a dotted one, else `install.<part>.<parameter>`. */
    readonly key?: string;
    readonly type: SettingType;
    /** The value when nothing is set, or the word REQUIRED. */
    readonly default: string;
    readonly words: string;
    readonly unit?: "usd" | "minutes" | "count";
    readonly loosens?: "higher" | "lower" | "on" | "off";
    readonly failClosed?: boolean;
    readonly rollout?: SettingRollout;
    readonly configKey?: ConfigKeyInfo;
}
/** The part of the built row that keeps the input's literal `packed` (or `undefined` when the row has none). */
type PackedOf<I> = I extends {
    readonly packed: infer P;
} ? P : undefined;
export type InstallRowOf<I extends InstallRowInput> = SettingRow & {
    readonly install: InstallInfo & {
        readonly packed: PackedOf<I>;
    };
};
export declare function installRow<const I extends InstallRowInput>(input: I): InstallRowOf<I>;
/** A config key that has no stack parameter of its own: the alert address (SSM settings) and Sign in with ChatGPT's two control-plane settings. */
export interface ConfigRowInput {
    readonly type: SettingType;
    readonly default: string;
    readonly words: string;
    readonly reader: "cli" | "broker";
    readonly configKey: ConfigKeyInfo;
}
export declare function configRow(input: ConfigRowInput): SettingRow;
export {};
