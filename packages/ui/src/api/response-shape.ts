import { AppMeResponseReaderSchema, SessionEventPageReaderSchema, SessionMessagePageReaderSchema, SessionResponseSchema } from "@agentx/contracts/web";
/** Only static schema field names may reach diagnostics; record keys and values never do. */
const FIELDS = new Set(["project", "name", "repositories", "defaultBranch", "latestRevision", "setup", "status", "running", "agents", "you", "budget", "learning", "knownFailing", "orgId", "sessionId", "costUsd", "money", "session"]);
/**
 * Schema keys that may appear below a root field in a path: every key of the session, identity and timeline schemas (read from the schemas, never from a response), and not the keys of a record, which can hold a customer's name.
 * A key that is not known is written as "*", and so is every array index.
 */
let known: Set<string> | undefined;
type Def = { type?: string; shape?: Record<string, unknown>; element?: unknown; innerType?: unknown; options?: unknown[]; in?: unknown; out?: unknown; getter?: () => unknown };
const defOf = (schema: unknown): Def | undefined => (schema as { _zod?: { def?: Def } } | undefined)?._zod?.def;
function collect(schema: unknown, into: Set<string>, seen: Set<unknown>): void {
 const def = defOf(schema);
 if (def === undefined || seen.has(def)) return;
 seen.add(def);
 if (def.shape !== undefined) for (const [key, field] of Object.entries(def.shape)) { into.add(key);collect(field, into, seen); }
 for (const next of [def.element, def.innerType, def.in, def.out, ...(def.options ?? [])]) collect(next, into, seen);
 if (def.type === "lazy" && typeof def.getter === "function") collect(def.getter(), into, seen);
}
function knownKeys(): Set<string> {
 if (known === undefined) { known = new Set(FIELDS);for (const schema of [SessionResponseSchema, AppMeResponseReaderSchema, SessionMessagePageReaderSchema, SessionEventPageReaderSchema]) collect(schema, known, new Set()); }
 return known;
}
const issuesOf = (error: unknown): Array<{ path?: unknown; code?: unknown }> => typeof error === "object" && error !== null && "issues" in error && Array.isArray(error.issues) ? error.issues as Array<{ path?: unknown; code?: unknown }> : [];
/** A path as it may be logged: known schema keys by name, everything else as "*". */
export const loggablePath = (path: unknown): string => Array.isArray(path) ? path.slice(0, 8).map((part: unknown) => typeof part === "string" && knownKeys().has(part) ? part : "*").join(".") : "";
export function logResponseShapeFailure(error: unknown): void {
 const issues = issuesOf(error);
 const fields = [...new Set(issues.flatMap((issue): string[] => {
  if (typeof issue !== "object" || issue === null || !Array.isArray(issue.path)) return [];
  const path: unknown[] = issue.path;
  // Only the root schema property is a field; nested record keys can contain customer data.
  const field = path[0];return typeof field === "string" && FIELDS.has(field) ? [field] : [];
 }))].slice(0, 12);
 // Where it failed and why (the schema's own reason code), never the value that failed.
 const paths = [...new Set(issues.map(issue => { const where = loggablePath(issue?.path);return typeof issue?.code === "string" && /^[a-z_]{1,40}$/u.test(issue.code) ? where + " (" + issue.code + ")" : where; }))].slice(0, 12);
 console.warn("cloud.response_shape_failure", { fields, paths });
}
/** A response that parsed once the parts that did not were left out. */
export function logResponseShapeDegraded(paths: readonly string[]): void { console.warn("cloud.response_shape_degraded", { paths: [...new Set(paths)].slice(0, 12) }); }
