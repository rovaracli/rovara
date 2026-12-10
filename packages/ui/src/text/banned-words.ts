// ONE-PLAN 1210 (PLAN.md 7.2, Appendix C.1): the words a person must never see. The engine may use them; a renderer may not. One deliberate wording pin that replaces many small ones (section 8.2):
// the task page's tests render every state and fail when any of these appears in the page's text. Add a word here, never a second list elsewhere.

/** Words and phrases matched as whole words, any case. */
const PLAIN = [
 "session", "sessions", "candidate", "claim", "claims", "criterion", "criteria", "tier", "dispatch", "fence", "pathspec", "digest", "schemaVersion", "head Rovara has checked", "revision",
 "install lines", "install script", "dev container", "readiness", "recipe", "meta repo", "operator", "operator records", "Rovara Code", "core engine", "Rovara's task engine", "execute-api",
 "Understand step", "Plan check", "Behind the scenes", "Switched AI model", "tool call", "memory search", "search team knowledge", "Full text",
];
/** Words that are banned only as written (the product names and the old run modes): "cloud" in a sentence about the weather is fine, "Cloud" as a product is not. */
const EXACT = ["Cloud", "Quick", "Full"];
/** Shapes rather than words: engine codes, ids, raw model ids, per-million-token prices and escape text. */
const SHAPES: ReadonlyArray<{ name: string; pattern: RegExp }> = [
 { name: "an engine error code", pattern: /\b(?:RUNTIME_UNAVAILABLE|TASK-READ-FAILED|USAGE_UNAVAILABLE|CANDIDATE_CHANGED|NOT_ON_CODE_YET)\b/u },
 { name: "a company id", pattern: /\borg_[a-z0-9]{6,}\b/u },
 { name: "a raw model id", pattern: /\b(?:claude-(?:sonnet|opus|haiku)-\d|anthropic\.claude|us\.anthropic\.|zai\.glm|gpt-\d)/iu },
 { name: "a per-million-token price", pattern: /\b(?:per (?:1M|million) tokens|\/\s?M tokens|per MTok)\b/iu },
 { name: "escape text", pattern: /\[U\+[0-9A-F]{4,6}\]|\\u[0-9a-fA-F]{4}|\\x[0-9a-fA-F]{2}/u },
];
const escape = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** Every banned word or shape found in `text`, by what it is ("session", "a raw model id"). Empty when the text is clean. */
export function bannedWordsIn(text: string): string[] {
 const found: string[] = [];
 for (const word of PLAIN) if (new RegExp(`(?<![\\w-])${escape(word)}(?![\\w-])`, "iu").test(text)) found.push(word);
 for (const word of EXACT) if (new RegExp(`(?<![\\w-])${escape(word)}(?![\\w-])`, "u").test(text)) found.push(word);
 for (const shape of SHAPES) if (shape.pattern.test(text)) found.push(shape.name);
 return found;
}
