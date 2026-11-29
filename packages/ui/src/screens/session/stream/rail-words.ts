import type { SessionActivityItem } from "@agentx/contracts/web";

// Plain words for the session page: what a tool call did in one line, the files it touched as repo-relative paths, and the JSON that stays behind a "Details" toggle.

/** A step's worker name as words: `plan_critic` reads "Plan critic". */
export function stepWords(label: string): string {
 const words = label.replace(/[_-]+/gu, " ").trim();
 return words === "" ? label : words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * A file path as the repository holds it: the agent's workspace keeps each checkout under `repo/<name>/`, so `repo/seller-intel/README.md` and
 * `/work/repo/seller-intel/README.md` are both `README.md`. A path outside such a folder is kept as it came (after the `./`).
 */
export function repoRelative(path: string): string {
 const clean = path.trim().replaceAll("\\", "/").replace(/^(?:\.\/)+/u, "");
 const inside = /^(?:\/(?:[^/]+\/)*?|)repo\/[^/]+\/(.+)$/u.exec(clean)?.[1];
 return inside ?? clean;
}

const fieldsOf = (args: string): Record<string, unknown> | undefined => {
 try {
  const value = JSON.parse(args) as unknown;
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
 } catch { return undefined; }
};
/** One string argument of a tool call; a call cut short by the clip is not valid JSON, so its first such field is still found. */
function field(args: string, keys: readonly string[]): string | undefined {
 const fields = fieldsOf(args);
 for (const key of keys) {
  const value = fields?.[key];
  if (typeof value === "string" && value !== "") return value;
  if (fields === undefined) {
   const found = new RegExp(`"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`, "u").exec(args)?.[1];
   if (found !== undefined && found !== "") return found.replaceAll("\\/", "/");
  }
 }
 return undefined;
}
const PATH_KEYS = ["path", "file_path", "filePath", "file", "filename"] as const;
const EDIT = new Set(["edit", "str_replace", "str_replace_editor", "apply_patch", "multi_edit", "multiedit", "replace", "patch"]);
const WRITE = new Set(["write", "create", "create_file", "write_file", "save"]);
const READ = new Set(["read", "read_file", "view", "open", "cat"]);
const RUN = new Set(["bash", "shell", "sh", "exec", "run", "command", "run_command", "execute", "terminal"]);
const LIST = new Set(["ls", "list", "list_files"]);
const SEARCH = new Set(["grep", "search", "find", "glob", "rg", "ripgrep", "find_files"]);
const SHORT = 60;
const short = (text: string): string => (text.length <= SHORT ? text : text.slice(0, SHORT - 1) + "…");

/** The path a tool call is about, repo-relative, or undefined when its arguments name none. */
export function toolPath(args: string): string | undefined {
 const path = field(args, PATH_KEYS);
 return path === undefined ? undefined : repoRelative(path);
}

/** What a tool call did, as one plain line a person reads ("Edited README.md", "Ran a command", "Submitted the plan check"). Never the arguments themselves. */
export function toolSummary(name: string, args: string): string {
 const key = name.trim().toLowerCase(), path = toolPath(args);
 if (EDIT.has(key)) return path === undefined ? "Edited a file" : "Edited " + path;
 if (WRITE.has(key)) return path === undefined ? "Wrote a file" : "Wrote " + path;
 if (READ.has(key)) return path === undefined ? "Read a file" : "Read " + path;
 if (RUN.has(key)) return "Ran a command";
 if (LIST.has(key)) return path === undefined ? "Listed files" : "Listed " + path;
 if (SEARCH.has(key)) { const pattern = field(args, ["pattern", "query"]); return pattern === undefined ? "Searched the code" : "Searched for " + short(pattern); }
 const submitted = /^submit[\s_-]+(.+)$/u.exec(key)?.[1];
 if (submitted !== undefined) return "Submitted the " + submitted.replace(/[_-]+/gu, " ").trim();
 return "Used " + stepWords(key).toLowerCase();
}

/** Text that is a JSON object or array (what a tool call's arguments and result are made of). */
export function looksLikeJson(text: string): boolean {
 const trimmed = text.trim();
 return (trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"));
}

/**
 * A timeline line that carries a JSON blob after its words ("Submit plan check {"points":[…]}") as its plain summary and the blob apart, so the blob can sit behind
 * "Details". A line with no such blob comes back whole, with no details.
 */
export function splitJsonTail(text: string): { summary: string; details: string | undefined } {
 const at = text.search(/[{[]/u);
 if (at <= 0) return { summary: text, details: undefined };
 const head = text.slice(0, at).trim(), tail = text.slice(at).trim();
 if (head === "" || !looksLikeJson(tail)) return { summary: text, details: undefined };
 return { summary: toolSummary(head.replace(/\s+/gu, "_"), tail), details: tail };
}

const EDITING = new Set([...EDIT, ...WRITE]);
/** The files the agent edited or wrote, repo-relative, once each, in the order it first touched them. */
export function editedPaths(items: readonly SessionActivityItem[]): string[] {
 const seen = new Set<string>();
 for (const item of items) {
  if (item.kind !== "tool" || !EDITING.has(item.name.trim().toLowerCase())) continue;
  const path = toolPath(item.args);
  if (path !== undefined) seen.add(path);
 }
 return [...seen];
}

export interface ChangedFile { repository?: string | undefined; path: string; added?: number | undefined; removed?: number | undefined }
/**
 * The changed files of a task, one row per file: Code's served list and the files the agent edited (when Code's list is empty or leaves one out), each path repo-relative so
 * `repo/seller-intel/README.md` and `README.md` are one file. A file Code counted keeps its counts.
 */
export function changedFileRows(served: readonly { repository: string; path: string; added: number; removed: number }[] | undefined, edited: readonly string[] = []): ChangedFile[] {
 const rows = new Map<string, ChangedFile>();
 for (const file of served ?? []) {
  const path = repoRelative(file.path), key = file.repository + "\u0000" + path, old = rows.get(key);
  rows.set(key, { repository: file.repository, path, added: Math.max(old?.added ?? 0, file.added), removed: Math.max(old?.removed ?? 0, file.removed) });
 }
 const known = new Set([...rows.values()].map(row => row.path));
 for (const path of edited) if (!known.has(path)) { known.add(path);rows.set("\u0000" + path, { path }); }
 return [...rows.values()];
}
