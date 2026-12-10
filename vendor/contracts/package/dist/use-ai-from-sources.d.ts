/** The sources a company may name, in the words the gateway knows them by (the gateway's `AGENT_AI_SOURCES`; a test holds them equal). */
export declare const USE_AI_FROM_SOURCES: readonly ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"];
export type UseAiFromSource = (typeof USE_AI_FROM_SOURCES)[number];
/** The most sources a list holds (every known source once). */
export declare const USE_AI_FROM_MAX: 6;
/** Said when a list being saved is not one the choice can hold. */
export declare const USE_AI_FROM_INVALID = "Use AI from must be everything connected, or a list of the AI sources shown, each once, in the order to try them.";
/** A saved choice as a person may SAVE it: "all", or a list of one to six known sources, each once, in order. Undefined for anything else (empty, a repeat, an unknown name, not a list). */
export declare function parseUseAiFromSources(value: unknown): "all" | UseAiFromSource[] | undefined;
/** Whether the choice a Save writes is one the choice can hold. A list that did not change is let through, so a record saved before this check can still be saved for another reason. */
export declare function sourcesSaveable(next: unknown, current: unknown): boolean;
/** The first choice and the sources after it, as the website's screens (and the old stored copy) say it. */
export interface FirstChoiceAndFallback {
    source: UseAiFromSource;
    fallback: UseAiFromSource[];
}
/**
 * A list as first choice and fallback; "all" for everything connected (no order is saved). Undefined: a stored list this choice cannot hold (an old row with an unknown name, a repeat, an empty list). Undefined is NEVER
 * "everything connected": the gateway allows only the known names in such a list (none when it names none), so a reader shows it as unreadable and asks for a new choice, never as the widest one.
 */
export declare function firstChoiceOfSources(sources: unknown): FirstChoiceAndFallback | "all" | undefined;
/** First choice and fallback as the list a Save takes; undefined when they are not a saveable list (a repeat of the first choice in the fallback, an unknown source, too many). */
export declare function sourcesOfFirstChoice(choice: {
    source: unknown;
    fallback?: unknown;
}): UseAiFromSource[] | undefined;
