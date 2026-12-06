// Batch 1205E: a model's friendly name. Code's newer reads send `displayName` next to a model id (the company's AI model, each step's model, the offered list); the readers hand every name they
// find to this table, and every place that lists models shows the friendly name when there is one and the id when there is not. Names are plain one-line text of up to 100 characters; anything else is
// ignored (the id shows alone). The id is never lost: places that can show more keep it in a tooltip or in small text next to the name.
const names = new Map<string, string>();
/** A friendly name as served: one plain line, 1 to 100 characters, no control characters; anything else is undefined. */
export function readDisplayName(value: unknown): string | undefined {
 return typeof value === "string" && value.length > 0 && Array.from(value).length <= 100 && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : undefined;
}
/** Remembers the names a read carried (an id with no valid name is left as it was). Returns what was valid, for the read's own result. */
export function rememberModelNames(found: Record<string, unknown> | undefined): Record<string, string> | undefined {
 if (found === undefined) return undefined;
 const valid: Record<string, string> = {};
 for (const [id, name] of Object.entries(found)) { const shown = readDisplayName(name); if (shown !== undefined) { valid[id] = shown; names.set(id, shown); } }
 return Object.keys(valid).length === 0 ? undefined : valid;
}
/** The friendly name served for this model id, if any read has carried one. */
export function friendlyModelName(id: string): string | undefined { return names.get(id); }
/** Test hook: forget every remembered name. */
export function forgetModelNames(): void { names.clear(); }
