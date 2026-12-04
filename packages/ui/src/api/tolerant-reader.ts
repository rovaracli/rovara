import { logResponseShapeDegraded, loggablePath } from "./response-shape.js";
import type { Reader } from "./client.js";

type Issue = { path?: unknown; code?: unknown; keys?: unknown };
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const MAX_ROUNDS = 8;
/** The value without the keys the schema's issues point at (an unexpected key, or a field whose value it could not read). Only object keys are left out, never array items. `undefined` when nothing could be left out. */
function without(value: unknown, issues: readonly Issue[]): { value: unknown; paths: string[] } | undefined {
 const copy = structuredClone(value), paths: string[] = [];
 for (const issue of issues) {
  const path = Array.isArray(issue.path) ? issue.path as unknown[] : [];
  let at: unknown = copy;
  const walk = issue.code === "unrecognized_keys" ? path : path.slice(0, -1);
  for (const part of walk) at = isObject(at) || Array.isArray(at) ? (at as Record<string | number, unknown>)[part as string | number] : undefined;
  if (!isObject(at)) continue;
  const drop = issue.code === "unrecognized_keys" && Array.isArray(issue.keys) ? issue.keys.filter((key): key is string => typeof key === "string") : typeof path.at(-1) === "string" ? [path.at(-1) as string] : [];
  for (const key of drop) if (key in at) { delete at[key];paths.push(loggablePath([...walk, key])); }
 }
 return paths.length === 0 ? undefined : { value: copy, paths };
}
/**
 * One field Code sent in a shape Cloud does not know yet (a new state, a new enum value, a new key) must not take a whole page down. This reader leaves out the parts the schema could not read, as long as what is left
 * still parses (a field the schema requires cannot be left out: then the read fails as before). Which parts were left out is logged, by schema path only, never by value.
 */
export function tolerantReader<T>(schema: Reader<T>): Reader<T> {
 return { parse(value: unknown): T {
  let current = value;const left: string[] = [];let first: unknown;
  for (let round = 0; round <= MAX_ROUNDS; round++) {
   try { const parsed = schema.parse(current);if (left.length > 0) logResponseShapeDegraded(left);return parsed; }
   catch (error) {
    first ??= error;
    const issues = typeof error === "object" && error !== null && "issues" in error && Array.isArray(error.issues) ? error.issues as Issue[] : [];
    const next = round === MAX_ROUNDS ? undefined : without(current, issues);
    if (next === undefined) throw first;
    current = next.value;left.push(...next.paths);
   }
  }
  throw first;
 } };
}
