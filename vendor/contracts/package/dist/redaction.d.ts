/** Whether a key (an object key, a KEY=value name, a --flag or an XML tag) names a credential. */
export declare function isCredentialKey(key: string): boolean;
export declare function redactText(text: string): string;
/**
 * A task's block reason as it is stored and as it is shown: redacted, then (when `max` is given) cut. It is redacted before it is cut, so a cut never leaves half of a secret in view. The words the engine
 * writes itself pass through unchanged. A reason stored before this was written is redacted when it is read; nothing stored is rewritten.
 */
export declare function redactBlockReason(reason: string, max?: number): string;
/** A workflow (or any object that may hold a `blockReason`) with its block reason redacted and cut to the 500 characters a stored reason may have (redaction can lengthen a text, so the cut is applied after it); the same object when it has none. */
export declare function withRedactedBlockReason<T extends {
    blockReason?: string | undefined;
}>(workflow: T): T;
/** A copy with every value under a credential-named key (string, number, array or object)
 * replaced, name/value pairs ({name: "DB_PASSWORD", value}) and argv flags handled, and
 * credential-shaped strings elsewhere, keys included, redacted; never mutates. */
export declare function redactSecrets(value: unknown): unknown;
