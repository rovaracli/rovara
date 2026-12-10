import { modelCompany } from "./models-node.js";
import { GATEWAY_AGENT_SOURCES } from "./model-gateway-token.js";
/** The sources a company's own key serves, and the one AI company each serves. Every other source (Rovara's AI, an own Bedrock, OpenRouter, an own endpoint) serves several AI companies. */
const SOURCE_MAKER = { anthropic_key: "anthropic", openai_key: "openai" };
/** What a source is called to people. */
export const SOURCE_WORDS = {
    rovara: "Rovara's AI", anthropic_key: "your Anthropic key", openai_key: "your OpenAI key", bedrock_byo: "your own Amazon Bedrock", openrouter_key: "your OpenRouter key", custom_endpoint: "your own endpoint",
};
export const sourceWords = (source) => SOURCE_WORDS[source] ?? source;
/** The AI companies the chosen sources serve: "all" when any source serves several (or the choice is everything), else the companies of the own keys chosen. */
export function makersOfSources(sources) {
    if (sources === "all")
        return "all";
    const makers = [];
    for (const source of sources) {
        const maker = SOURCE_MAKER[source];
        if (maker === undefined)
            return "all";
        if (!makers.includes(maker))
            makers.push(maker);
    }
    return makers;
}
/**
 * What the record's rules mean for its steps. Without a saved setup: the rules as saved. With one: the sources as saved, Rovara's AI never a stand-in, the AI companies those sources serve, no minimum tier.
 * Pure; the same answer for the hosted resolver, the Preview and the Save.
 */
export function effectiveModelRules(rules, setup) {
    if (setup === undefined)
        return { rules, fromSources: false };
    return deriveFromSources(rules);
}
/** The rules the sources choice alone gives (what a company would run under once it saves a setup). */
export function deriveFromSources(rules) {
    return { rules: { sources: rules.sources, rovaraAi: "never", makersAllowed: makersOfSources(rules.sources), minimumTier: "small" }, fromSources: true };
}
/** The sources that can serve a model, read from its identity: an own key serves its own AI company's models; Claude (by engine name) comes through Anthropic's key, Rovara's AI or the company's Bedrock; a Bedrock id through Rovara's AI or the company's Bedrock. */
export function sourcesServing(model) {
    switch (model.provider.toLowerCase()) {
        case "anthropic": return ["anthropic_key", "rovara", "bedrock_byo"];
        case "openai": return ["openai_key"];
        case "openrouter": return ["openrouter_key"];
        case "amazon-bedrock": return ["rovara", "bedrock_byo"];
        default: return ["custom_endpoint"];
    }
}
/** Whether the rules allow the model's AI company. */
export const makerAllowedBy = (rules, model) => rules.makersAllowed === "all" || rules.makersAllowed.includes(modelCompany(model));
/** Whether one of the chosen sources can serve the model. */
export const sourceAllowedBy = (rules, model) => rules.sources === "all" || sourcesServing(model).some((source) => rules.sources.includes(source));
/** Why the rules turn a model off: its AI company is not allowed, or none of the chosen sources serves it. Undefined: the rules allow it. */
export function modelOffBy(rules, model) {
    if (!makerAllowedBy(rules, model))
        return "maker";
    return sourceAllowedBy(rules, model) ? undefined : "source";
}
/**
 * SOURCE-PIN: the sources the model gateway may use for a company's calls, for the signed `srcs` claim of its task tokens. Undefined is the LEGACY behaviour and means "no pin": the company has not saved a setup (its old rules keep
 * their own lines, the gateway picks from its saved order as it always did), or its choice is "everything connected". A saved setup that names sources gives exactly those the gateway knows, in the order saved (a name the gateway has
 * no source for is dropped, so a list of only unknown names allows none: the pin fails closed, never open). The same derivation as the hosted resolver, the Preview and the Save (`effectiveModelRules`).
 */
export function allowedAgentSources(rules, setup) {
    const effective = effectiveModelRules(rules, setup);
    if (!effective.fromSources || effective.rules.sources === "all")
        return undefined;
    const known = GATEWAY_AGENT_SOURCES;
    const out = [];
    for (const source of effective.rules.sources)
        if (known.includes(source) && !out.includes(source))
            out.push(source);
    return out;
}
