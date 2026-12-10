import type { ModelRules } from "./app-model-selection.js";
import type { ModelSetup } from "./model-setup.js";
import { type ModelIdentifier } from "./models-node.js";
import { GATEWAY_AGENT_SOURCES } from "./model-gateway-token.js";
/** What a source is called to people. */
export declare const SOURCE_WORDS: Readonly<Record<string, string>>;
export declare const sourceWords: (source: string) => string;
/** The AI companies the chosen sources serve: "all" when any source serves several (or the choice is everything), else the companies of the own keys chosen. */
export declare function makersOfSources(sources: ModelRules["sources"]): ModelRules["makersAllowed"];
/** The rules a company's steps run under, and whether the sources choice derived them (a setup is saved) or they are the old rules kept as they were. */
export interface EffectiveModelRules {
    rules: ModelRules;
    /** True: a setup is saved and the "Use AI from" choice decides everything. False: the old rules, unchanged. */
    fromSources: boolean;
}
/**
 * What the record's rules mean for its steps. Without a saved setup: the rules as saved. With one: the sources as saved, Rovara's AI never a stand-in, the AI companies those sources serve, no minimum tier.
 * Pure; the same answer for the hosted resolver, the Preview and the Save.
 */
export declare function effectiveModelRules(rules: ModelRules, setup: ModelSetup | undefined): EffectiveModelRules;
/** The rules the sources choice alone gives (what a company would run under once it saves a setup). */
export declare function deriveFromSources(rules: ModelRules): EffectiveModelRules;
/** The sources that can serve a model, read from its identity: an own key serves its own AI company's models; Claude (by engine name) comes through Anthropic's key, Rovara's AI or the company's Bedrock; a Bedrock id through Rovara's AI or the company's Bedrock. */
export declare function sourcesServing(model: ModelIdentifier): readonly string[];
/** Whether the rules allow the model's AI company. */
export declare const makerAllowedBy: (rules: ModelRules, model: ModelIdentifier) => boolean;
/** Whether one of the chosen sources can serve the model. */
export declare const sourceAllowedBy: (rules: ModelRules, model: ModelIdentifier) => boolean;
/** Why the rules turn a model off: its AI company is not allowed, or none of the chosen sources serves it. Undefined: the rules allow it. */
export declare function modelOffBy(rules: ModelRules, model: ModelIdentifier): "maker" | "source" | undefined;
/**
 * SOURCE-PIN: the sources the model gateway may use for a company's calls, for the signed `srcs` claim of its task tokens. Undefined is the LEGACY behaviour and means "no pin": the company has not saved a setup (its old rules keep
 * their own lines, the gateway picks from its saved order as it always did), or its choice is "everything connected". A saved setup that names sources gives exactly those the gateway knows, in the order saved (a name the gateway has
 * no source for is dropped, so a list of only unknown names allows none: the pin fails closed, never open). The same derivation as the hosted resolver, the Preview and the Save (`effectiveModelRules`).
 */
export declare function allowedAgentSources(rules: ModelRules, setup: ModelSetup | undefined): Array<typeof GATEWAY_AGENT_SOURCES[number]> | undefined;
