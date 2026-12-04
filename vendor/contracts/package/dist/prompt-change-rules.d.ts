/** Narrow static rules, not a resolver: TS/JS/Python and line/token based JSON/YAML/TOML/env/INI.
 * AI signals: SDK import/require (openai, anthropic, @anthropic-ai/sdk, @google/genai, @google/generative-ai,
 * google.genai, google.generativeai, ai, @ai-sdk/*, langchain*, cohere, litellm, ollama), a model prefix below,
 * or a prompts/models/llm/ai/agents folder. Model/template/content/input/settings need that signal; input also needs an SDK call.
 * Named prompts match whole underscore/camelCase parts; DIR/PATH/STATUS/TIMEOUT/ROOT/FILE/URL suffixes are excluded.
 * SDK system/messages text blocks are recognized without a separate file-level signal.
 * Unsupported languages, variable resolution, YAML aliases/merges and computed keys are deliberately not guessed.
 */
import type { ModelFamily } from "./model-catalog.js";
export declare const SETTING_ALIASES: Map<string, "seed" | "max_tokens" | "temperature" | "top_p" | "top_k" | "stop_sequences" | "frequency_penalty" | "presence_penalty" | "response_format" | "reasoning_effort" | "thinking_budget" | "tool_choice">;
export declare const SYSTEM_KEYS: Set<string>;
export declare const PROMPT_KEYS: Set<string>;
export declare const MODEL_KEYS: Set<string>;
export declare const CONFIG_MODEL_KEYS: Set<string>;
export declare function promptConstantName(name: string): boolean;
export declare const TOOL_KEYS: Set<string>;
export declare const PROMPT_CALLS: Set<string>;
export declare const MODEL_CALLS: Set<string>;
export declare const SDK_CALLS: Set<string>;
/** UNVERIFIED: every prefix here is a static hint from the brief, not proven by a vendor SDK run. */
export declare const MODEL_PREFIXES: ReadonlyArray<readonly [ModelFamily, readonly string[]]>;
export declare function modelFamily(value: string): ModelFamily | null;
export declare function promptFilePath(path: string): boolean;
export declare function sourceMode(path: string): "code" | "config" | "other";
export declare function aiPath(path: string): boolean;
export declare function knownSdk(value: string): boolean;
/** DEC170: whole names only, gated by a file AI signal. Values never leave as text.
 * SDK shapes are static lexical hints, UNVERIFIED against running vendor SDKs. */
export type ExtendedChangeKind = "provider" | "retrieval" | "context_assembly" | "output_parsing";
export declare function extendedKeyKind(key: string): ExtendedChangeKind | undefined;
export declare const EXTENDED_CALLS: Map<string, ExtendedChangeKind>;
export declare function providerSdk(value: string): boolean;
