import type { SessionActivityItem } from "@agentx/contracts/web";
import { rovaraWords } from "../../../text/rovara-words.js";

// Plain words for the session page: what a tool call did in one line, the files it touched as repo-relative paths, and the JSON that stays behind a "Details" toggle.

/** The steps Rovara runs for every task, in the words a person uses. Any other step reads as its own name with the underscores gone. */
const STEP_NAMES: Readonly<Record<string, string>> = { prepare: "Getting the project ready", prepare_build: "Installing dependencies for the build", task: "Working on the task", plan_critic: "Checking the plan", publish: "Pull request" };
/** A step's worker name as words: `plan_critic` reads "Checking the plan", an unlisted `deploy_check` reads "Deploy check". */
export function stepWords(label: string): string { return STEP_NAMES[label.trim().toLowerCase()] ?? spaced(label); }
/** A worker or tool name with its underscores gone and a capital first letter. */
function spaced(name: string): string {
 const words = name.replace(/[_-]+/gu, " ").trim();
 return words === "" ? name : words.charAt(0).toUpperCase() + words.slice(1);
}

const STATUS_NAMES: Readonly<Record<string, string>> = { accepted: "waiting to start", queued: "waiting to start", running: "running", dispatching: "starting", starting: "starting", succeeded: "done", failed: "failed", cancelled: "stopped", canceled: "stopped" };
/** A step's status as a person says it: `ACCEPTED` reads "waiting to start", `SUCCEEDED` reads "done". */
export function statusWords(status: string, step?: string): string {
 const lower = status.trim().toLowerCase();
 // The publish step's "done" is the pull request being opened (G1204-138: "Publish · done" is jargon).
 if (step !== undefined && step.trim().toLowerCase() === "publish" && lower === "succeeded") return "opened";
 return STATUS_NAMES[lower] ?? lower.replace(/[_-]+/gu, " ");
}

/** What Rovara is doing at each stage of a task, as the end of "Now ..." / "Stopped while ...": "Now understanding the request", "Stopped while checking the change". Any other stage reads as its own name in lower case. */
const STAGE_ACTIONS: Readonly<Record<string, string>> = {
 UNDERSTAND: "understanding the request", PLAN: "writing the plan", PLAN_CRITIQUE: "checking the plan", PLAN_REVIEW: "waiting for the plan review", IMPLEMENT: "building the change", VERIFY: "checking the change",
 REVIEW: "reviewing the change", PULL_REQUEST: "opening the pull request", WAIT_FOR_MERGE: "waiting for the merge", MERGED: "merging",
};
const stageAction = (stage: string): string => STAGE_ACTIONS[stage] ?? (stage.replace(/[_-]+/gu, " ").trim().toLowerCase() || "the task");
/** Code's own progress line for a stage: "Now at UNDERSTAND". It is a stage code, not words. */
const NOW_AT_STAGE = /^Now at ([A-Z][A-Z_]*)$/u;
/** Whether a timeline line is Code's "Now at <STAGE>" line (the one that, on a stopped task, says where it stopped). */
export const isNowAtStage = (text: string): boolean => NOW_AT_STAGE.test(text.trim());
/** The project's How we work name for each workflow stage (the same names as "Where this task is"). */
const STAGE_STEP_NAMES: Record<string, string> = { UNDERSTAND: "Understand", PLAN: "Plan", PLAN_CRITIQUE: "Plan check", PLAN_REVIEW: "Plan approval", IMPLEMENT: "Build", VERIFY: "Check", REVIEW: "Review", PULL_REQUEST: "Pull request", WAIT_FOR_MERGE: "Pull request", MERGED: "Merged" };
/**
 * Code's "Now at <STAGE>" line in words: "Now at Build" while the task goes on, and where it ended once it did ("Failed at Build" / "Stopped at Build"). Any other line is returned as it is.
 * A stage this build has no name for reads as its own words in lower case, never as the code.
 */
export function stageLineWords(text: string, ended?: "failed" | "stopped"): string {
 const stage = NOW_AT_STAGE.exec(text.trim());
 if (stage === null) return text;
 const name = STAGE_STEP_NAMES[stage[1]!] ?? stageAction(stage[1]!);
 return (ended === "failed" ? "Failed at " : ended === "stopped" ? "Stopped at " : "Now at ") + name;
}

const STEP_STATUS = /^([A-Za-z][\w ]*?) · (accepted|queued|running|succeeded|failed|cancelled|canceled)$/iu;
const STEP_ALONE = /^Step (accepted|queued|running|succeeded|failed|cancelled|canceled)\.$/iu;
/**
 * A line of the task's own timeline in plain words: "Prepare · accepted" reads "Getting the project ready · waiting to start", "Task · succeeded" reads "Working on the task · done",
 * and "Step running." reads "This step is running." A "Now at <stage>" line that is no longer the task's present (`past`) reads "Started <what>", never "Now". Any other line is returned as it was.
 */
export function plainEventText(text: string, finished = false, stoppedHere = false, past = false): string {
 if (REVIEW_NOTE.test(text.trim())) return reviewNoteWords(text, finished);
 const switched = routeSwitchWords(text);
 if (switched !== undefined) return switched;
 const stage = NOW_AT_STAGE.exec(text.trim());
 if (stage !== null) return (stoppedHere ? "Stopped while " : past ? "Started " : "Now ") + stageAction(stage[1]!);
 if (/^dispatch(?:ing|ed)\b/iu.test(text.trim())) return "Handing the work to the agent.";
 const named = STEP_STATUS.exec(text.trim());
 if (named !== null) return stepWords(named[1]!) + " · " + statusWords(named[2]!, named[1]);
 const alone = STEP_ALONE.exec(text.trim());
 if (alone === null) return text;
 const status = alone[1]!.toLowerCase();
 return status === "failed" ? "This step failed." : "This step is " + statusWords(status) + ".";
}

const OPEN_STEP = new Set(["accepted", "queued", "running"]);
/**
 * The indexes of the timeline lines that are out of date: a step's "waiting to start" or "running" line that a later line of the same step has replaced ("Getting the project ready · waiting to start"
 * above its own "done"). A finished, failed or stopped line is history and stays; so does the newest line of a step, whatever it says.
 */
export function supersededStepLines(lines: readonly string[]): ReadonlySet<number> {
 const gone = new Set<number>(), later = new Set<string>();
 for (let index = lines.length - 1; index >= 0; index -= 1) {
  const named = STEP_STATUS.exec(lines[index]!.trim());
  if (named === null) continue;
  const label = stepWords(named[1]!).toLowerCase();
  if (OPEN_STEP.has(named[2]!.toLowerCase()) && later.has(label)) gone.add(index);
  later.add(label);
 }
 return gone;
}

/** Rovara's own progress line for a review: "Rovara is running the code review on this candidate." (saved activity from before the rename says "AgentX"). A person reads "the change", never "candidate" (G1204-71). */
const REVIEW_NOTE = /^(?:Rovara|AgentX) is running the (code|security) review on this candidate\.$/u;
const REVIEW_OPEN = new Set(["accepted", "queued", "starting", "pending", "running"]);
/** A line Rovara wrote about its own work, with the old product name in it ("AgentX is running ...") read as Rovara. The agent's own words are never passed through this. */
export { rovaraWords };
/**
 * A review's progress line once the review is over: "is running" would read as live for the rest of the task, so it says the review ran. While it runs the line is kept as it was
 * (with the product's name); any other line is returned as it was.
 */
export function reviewNoteWords(text: string, finished: boolean): string {
 const review = REVIEW_NOTE.exec(text.trim());
 return review === null ? text : finished ? `Rovara ran the ${review[1]!} review on the change.` : `Rovara is running the ${review[1]!} review on the change.`;
}
/**
 * Which review progress lines in a run of lines are over: a line is over when the run is over (`over`), or when a later line says something else happened
 * (`milestone`: a step, a note, a status or an error, never a tool call or a message), or when its own step ended (`stepEnded`). Returns the indexes.
 */
export function finishedReviewLines(lines: ReadonlyArray<{ text: string | undefined; milestone: boolean; stepEnded?: boolean }>, over: boolean): ReadonlySet<number> {
 const done = new Set<number>();
 let later = false;
 for (let index = lines.length - 1; index >= 0; index -= 1) {
  const line = lines[index]!;
  if (line.text !== undefined && REVIEW_NOTE.test(line.text.trim()) && (over || later || line.stepEnded === true)) done.add(index);
  if (line.milestone) later = true;
 }
 return done;
}
/** The activity items whose review progress line is over (keyed by operation, sequence and kind), given whether the session has ended. */
export function finishedReviewItems(items: readonly SessionActivityItem[], over: boolean): ReadonlySet<string> {
 const stepEnded = new Set(items.flatMap(item => (item.kind === "step" && item.status !== undefined && !REVIEW_OPEN.has(item.status.trim().toLowerCase()) ? [item.operationId] : [])));
 const lines = items.map(item => ({ text: item.kind === "note" ? item.text : undefined, milestone: item.kind === "step" || item.kind === "note" || item.kind === "error" || item.kind === "retry", stepEnded: stepEnded.has(item.operationId) }));
 return new Set([...finishedReviewLines(lines, over)].map(index => activityKey(items[index]!)));
}
/** One activity item's key: its operation, its sequence and its kind. */
export const activityKey = (item: SessionActivityItem): string => item.operationId + ":" + String(item.sequence) + ":" + item.kind;

/** Names that stay in capitals ("gpt-5" reads "GPT 5", "zai.glm-4.7" reads "GLM 4.7"). */
const ACRONYMS: ReadonlySet<string> = new Set(["gpt", "glm", "llm", "ai"]);
/**
 * A routed model id as the person reads it: "rovara-route/zai.glm-4.7" is "GLM 4.7", "rovara-route/gpt-5" is "GPT 5", "claude-opus-5-5" is "Claude Opus 5.5". The route prefix and the provider before a dot are
 * the machine's; numbers that follow each other join with a dot.
 */
export function routedModelName(id: string): string {
 const last = id.trim().split("/").pop() ?? id;
 const bare = /^[a-z][a-z0-9]*\.([a-z].*)$/iu.exec(last)?.[1] ?? last;
 const words: string[] = [];
 for (const part of bare.split(/[-_\s]+/u).filter(Boolean)) {
  const previous = words[words.length - 1];
  if (/^\d+(?:\.\d+)*$/u.test(part) && previous !== undefined && /^\d+(?:\.\d+)*$/u.test(previous)) words[words.length - 1] = previous + "." + part;
  else words.push(ACRONYMS.has(part.toLowerCase()) ? part.toUpperCase() : /^\d/u.test(part) ? part : part.charAt(0).toUpperCase() + part.slice(1));
 }
 return words.join(" ");
}
/** Code's model-route line ("... built on rovara-route/gpt-5 and continues on rovara-route/zai.glm-4.7"): the engineer's ids, said as a switch of AI model. Undefined for any other line. */
const ROUTE_SWITCH = /\bbuilt on ([\w./:-]*\w) and continues on ([\w./:-]*\w)/iu;
export function routeSwitchWords(text: string): string | undefined {
 const match = ROUTE_SWITCH.exec(text);
 return match === null ? undefined : "Switched AI model to " + routedModelName(match[2]!) + ".";
}
/** What Rovara said to the agent, in one plain line: the prompt itself (the request, the plan format, the rules) is for engineers and stays behind "Technical detail". */
export function promptWords(text: string): string {
 return /\bcould not be read as an? (?:AgentX|Rovara) plan\b/iu.test(text) ? "Rovara asked the agent to fix the plan's format." : "Rovara gave the agent its instructions.";
}

/** A note Rovara wrote for its engineers (what it could or could not read of the repository), not for the person: it stays behind a "Technical note" fold. */
export const isTechnicalNote = (text: string): boolean => /\bbase commit\b|\bcontext file\b|\brule files\b/iu.test(text);

/**
 * A note as the person reads it. Rovara Code before the plain wording said "The plan could not be read; the agent is asked to answer again." with no reason; saved activity still has those lines.
 */
export function plainNote(text: string, finished = false): string {
 const switched = routeSwitchWords(text);
 if (switched !== undefined) return switched;
 const read = /^The (plan check|plan|diagnosis|proposal|spec) could not be read; the agent is asked to answer again\.$/u.exec(text.trim());
 return read === null ? reviewNoteWords(rovaraWords(text), finished) : `The ${read[1]!} wasn't in the shape Rovara needs, so the agent is asked to write it again.`;
}

/** A fenced code block (its opening line included, an unclosed one to the end): code the person may need, so its words are never changed. */
const FENCED_BLOCK = /(```[\s\S]*?(?:```|$))/u;
/** The engine's block name (`agentx-plan`, plain or in single backticks) as a word of its own, not part of a path, a URL, a package or a file name, with the word "block" or "fence" that follows it. */
const ENGINE_BLOCK_NAME = /(?<![\w./@:-])`?agentx-([a-z]+)`?(?![\w@/-]|\.\w)(?:\s+(?:fenced\s+|code\s+)?(?:block|fence))?/giu;
/**
 * An agent's own words with the engine's names taken out: the agent repeats what it was told ("ending with the agentx-plan block"), and a person reads "the plan". The name of a plan block or any other
 * `agentx-` block, with its word "block" or "fence", reads as the plain word; "AgentX" reads "Rovara". Display only: the raw text stays under Technical detail. Fenced code is left exactly as it is.
 */
export function plainAgentWords(text: string): string {
 return text.split(FENCED_BLOCK).map((piece, index) => index % 2 === 1 ? piece : rovaraWords(piece.replace(ENGINE_BLOCK_NAME, (_all, name: string) => name.toLowerCase()))).join("");
}

/** The lines the plan step says when its answer was not in the shape Rovara needs, in the present words and the older ones (`plainNote` maps those). */
const PLAN_RETRY_NOTE = /^The plan (?:still )?(?:could not be used|wasn't in the shape Rovara needs|could not be read)\b/u;
/**
 * The activity with a plan-retry line said once by the step that said it. A step that repeats the very same line (same words, same step) says nothing new the second time. A line from another step stays, because
 * each step makes its own retry, and so does a line that differs (another reason, "still could not be used") or a later attempt; nothing distinct is hidden.
 */
export function withoutRepeatedPlanNotes<T extends SessionActivityItem>(items: readonly T[]): T[] {
 const seen = new Set<string>();
 return items.filter(item => {
  if (item.kind !== "note") return true;
  const words = plainNote(item.text);
  if (!PLAN_RETRY_NOTE.test(words)) return true;
  const key = item.operationId + "\n" + words;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
 });
}

/** One part of an agent's message: prose to read, or a block (a plan as JSON, a long listing) that stays folded behind its label. */
export type MessagePart = { kind: "prose"; text: string } | { kind: "folded"; label: string; text: string };
const FENCE = /```([^\n`]*)\n([\s\S]*?)(?:```|$)/gu;
/** A plan's own fenced JSON (the draft the agent hands to Rovara): for engineers and for the Plan panel's draft, never part of the feed. */
const PLAN_FENCE = /```agentx-plan\b[^\n]*\n[\s\S]*?(?:```|$)/giu;
/** The text without its `agentx-plan` blocks (and whatever blank lines they leave). */
export const withoutPlanFence = (text: string): string => text.replace(PLAN_FENCE, "").replace(/\n{3,}/gu, "\n\n").trim();
/** The label of a folded plan: its raw JSON is for engineers, so the person opens it on purpose. */
export const PLAN_AS_DATA = "Show the plan as data";
const PLAN_KEYS = /"(?:claims|tasks|schemaVersion)"\s*:/u;
const foldLabel = (info: string): string => (/^agentx-plan\b/iu.test(info.trim()) ? PLAN_AS_DATA : /^agentx-/iu.test(info.trim()) ? "What the agent wrote for Rovara" : "Code the agent wrote");
/**
 * An agent's message split so what the person reads is prose: a fenced block of more than one line (the plan's JSON above all) folds behind a label, and a message that is only JSON folds whole.
 * A short code block (one line) stays where it is.
 */
export function messageParts(text: string): MessagePart[] {
 if (/^\s*[{[]/u.test(text) && text.trim().length > 120 && !text.includes("```")) return [{ kind: "folded", label: PLAN_KEYS.test(text) ? PLAN_AS_DATA : "What the agent wrote for Rovara", text }];
 const parts: MessagePart[] = [];
 let last = 0;
 for (const match of text.matchAll(FENCE)) {
  const body = match[2] ?? "";
  if (!body.trim().includes("\n")) continue;
  const before = text.slice(last, match.index).trim();
  if (before !== "") parts.push({ kind: "prose", text: plainAgentWords(before) });
  parts.push({ kind: "folded", label: foldLabel(match[1] ?? ""), text: body.trimEnd() });
  last = match.index + match[0].length;
 }
 const rest = text.slice(last).trim();
 if (rest !== "" || parts.length === 0) parts.push({ kind: "prose", text: plainAgentWords(last === 0 ? text : rest) });
 return parts;
}

/** The repositories a task is known to work in, by the folder name the agent's workspace keeps each under (`repo/<name>/`): name to "owner/name" (undefined when only the folder is known). */
export type RepoNames = ReadonlyMap<string, string | undefined>;
export const NO_REPOS: RepoNames = new Map();
/** The folder names of `owner/name` repository names. */
export function repoNamesOf(repositories: Iterable<string | undefined>): RepoNames {
 const names = new Map<string, string | undefined>();
 for (const repository of repositories) if (repository !== undefined && repository !== "") names.set(repository.split("/").pop()!, repository);
 return names;
}
const IN_REPO = /^(?:\/(?:[^/]+\/)*?|)repo\/([^/]+)\/(.+)$/u;
/** The agent's machine keeps the project under /mnt/workspace: that prefix is the machine's, never the person's, so a path is shown from the project's own folder down. */
const tidy = (path: string): string => path.trim().replaceAll("\\", "/").replace(/^\/mnt\/workspace\/+/u, "").replace(/^(?:\.\/)+/u, "");
/**
 * A file path split into its repository and the path inside it. The agent's workspace keeps each checkout under `repo/<name>/`, so `repo/seller-intel/README.md` is
 * `README.md` of seller-intel, but only when `<name>` is a repository the task is known to use; any other path (a project's own `repo/utils/x.ts`) is kept as it is.
 */
export function repoPath(path: string, repos: RepoNames = NO_REPOS): { repository?: string; path: string } {
 const clean = tidy(path), match = IN_REPO.exec(clean);
 if (match === null || !repos.has(match[1]!)) return { path: clean };
 const repository = repos.get(match[1]!);
 return repository === undefined ? { path: match[2]! } : { repository, path: match[2]! };
}
export const repoRelative = (path: string, repos: RepoNames = NO_REPOS): string => repoPath(path, repos).path;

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
/** What an agent's "submit ..." tool call means to a person: it handed its work to Rovara. */
const SUBMIT_WORDS: Readonly<Record<string, string>> = { understanding: "Shared its understanding of the request", "plan check": "Reported what the plan check found", plan: "Handed in the plan" };
const SHORT = 60;
const short = (text: string): string => (text.length <= SHORT ? text : text.slice(0, SHORT - 1) + "…");

/** The path a tool call is about, repo-relative, or undefined when its arguments name none. */
export function toolPath(args: string, repos: RepoNames = NO_REPOS): string | undefined {
 const path = field(args, PATH_KEYS);
 return path === undefined ? undefined : repoRelative(path, repos);
}

/** What a tool call did, as one plain line a person reads ("Edited README.md", "Ran a command", "Submitted the plan check"). Never the arguments themselves. */
export function toolSummary(name: string, args: string, repos: RepoNames = NO_REPOS): string {
 const key = name.trim().toLowerCase(), path = toolPath(args, repos);
 if (EDIT.has(key)) return path === undefined ? "Edited a file" : "Edited " + path;
 if (WRITE.has(key)) return path === undefined ? "Wrote a file" : "Wrote " + path;
 if (READ.has(key)) return path === undefined ? "Read a file" : "Read " + path;
 if (RUN.has(key)) return "Ran a command";
 if (LIST.has(key)) return path === undefined ? "Listed files" : "Listed " + path;
 if (SEARCH.has(key)) {
  const pattern = field(args, ["pattern", "query"]);
  // A pattern with no letters or digits in it ("**/*") is "everything": say that, not the glob.
  if (pattern === undefined) return "Searched the code";
  return /[\p{L}\p{N}]/u.test(pattern) ? "Searched for " + short(repoRelative(pattern, repos)) : "Looked through the project's files";
 }
 const submitted = /^submit[\s_-]+(.+)$/u.exec(key)?.[1];
 if (submitted !== undefined) { const what = submitted.replace(/[_-]+/gu, " ").trim();return SUBMIT_WORDS[what] ?? "Handed in the " + what; }
 return "Used " + spaced(key).toLowerCase();
}

/** Text that is a JSON object or array (what a tool call's arguments and result are made of). */
export function looksLikeJson(text: string): boolean {
 const trimmed = text.trim();
 return (trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"));
}

const isTool = (key: string): boolean => EDIT.has(key) || WRITE.has(key) || READ.has(key) || RUN.has(key) || LIST.has(key) || SEARCH.has(key) || /^submit_/u.test(key);
/**
 * A timeline line of a tool call that carries a JSON blob after its words ("Submit plan check {"points":[…]}"): its plain summary and the blob apart, so the blob can sit
 * behind "Details". Only a line of kind "tool" whose words start with a tool name is split; every other line (a status, an error, a note) comes back whole, whatever it carries.
 */
export function splitJsonTail(text: string, kind: string, repos: RepoNames = NO_REPOS): { summary: string; details: string | undefined } {
 const whole = { summary: text, details: undefined };
 const at = text.search(/[{[]/u);
 if (kind !== "tool" || at <= 0) return whole;
 const head = text.slice(0, at).trim(), tail = text.slice(at).trim();
 if (head === "" || !looksLikeJson(tail)) return whole;
 const key = head.toLowerCase().replace(/\s+/gu, "_");
 if (isTool(key)) return { summary: toolSummary(key, tail, repos), details: tail };
 return isTool(head.split(/\s+/u)[0]!.toLowerCase()) ? { summary: head, details: tail } : whole;
}

/** The words a failed tool call gives for its failure: an `error` or `message` field when the result is JSON, else its first line, clipped. */
export function failureLine(result: string): string {
 const fields = fieldsOf(result), said = fields === undefined ? undefined : [fields["error"], fields["message"]].find((value): value is string => typeof value === "string" && value !== "");
 const line = (said ?? result).split(/\r?\n/u).find(each => each.trim() !== "")?.trim() ?? "";
 return line.length <= 160 ? line : line.slice(0, 159) + "…";
}

const EDITING = new Set([...EDIT, ...WRITE]);
/** The files the agent edited or wrote, once each, in the order it first touched them. A path under `repo/<name>/` is that repository's file when the task is known to use `<name>` (or the same file is also named without the folder). */
export function editedPaths(items: readonly SessionActivityItem[], repos: RepoNames = NO_REPOS): Array<{ repository?: string; path: string }> {
 const raw = new Set<string>();
 for (const item of items) {
  if (item.kind !== "tool" || !EDITING.has(item.name.trim().toLowerCase())) continue;
  const path = field(item.args, PATH_KEYS);
  if (path !== undefined) raw.add(tidy(path));
 }
 // `repo/seller-intel/README.md` beside a plain `README.md`: the folder is a checkout's, even when no pull request or served file names the repository yet.
 const known = new Map(repos);
 for (const path of raw) { const match = IN_REPO.exec(path); if (match !== null && raw.has(match[2]!) && !known.has(match[1]!)) known.set(match[1]!, undefined); }
 const seen = new Set<string>(), found: Array<{ repository?: string; path: string }> = [];
 for (const path of raw) {
  const file = repoPath(path, known), key = (file.repository ?? "") + "\u0000" + file.path;
  if (!seen.has(key)) { seen.add(key);found.push(file); }
 }
 return found;
}

export interface ChangedFile { repository?: string | undefined; path: string; added?: number | undefined; removed?: number | undefined }
/** A file Code listed, its path inside its repository. */
export const servedPath = (file: { repository: string; path: string }, repos: RepoNames = NO_REPOS): string => repoRelative(file.path, new Map([...repos, ...repoNamesOf([file.repository])]));
/**
 * The changed files of a task, one row per file and repository: Code's served list, and the files the agent edited that Code's list leaves out. Paths are relative to their
 * repository, so `repo/seller-intel/README.md` and `README.md` of seller-intel are one file, while `README.md` of two repositories stay two rows. A file Code counted keeps its counts.
 */
export function changedFileRows(served: readonly { repository: string; path: string; added: number; removed: number }[] | undefined, edited: ReadonlyArray<{ repository?: string; path: string }> = [], repos: RepoNames = NO_REPOS): ChangedFile[] {
 const rows = new Map<string, ChangedFile>();
 for (const file of served ?? []) {
  const path = servedPath(file, repos), key = file.repository + "\u0000" + path, old = rows.get(key);
  rows.set(key, { repository: file.repository, path, added: Math.max(old?.added ?? 0, file.added), removed: Math.max(old?.removed ?? 0, file.removed) });
 }
 // An edit with no repository (a plain path in the agent's own checkout) belongs to the task's repository when only one is known.
 const repositories = new Set([...rows.values(), ...edited].flatMap(row => row.repository === undefined ? [] : [row.repository])), only = repositories.size === 1 ? [...repositories][0] : undefined;
 for (const file of edited) {
  const repository = file.repository ?? only, key = (repository ?? "") + "\u0000" + file.path;
  if (!rows.has(key)) rows.set(key, repository === undefined ? { path: file.path } : { repository, path: file.path });
 }
 return [...rows.values()];
}

/** A bare "Approved" line (a decision's own word, with nothing saying what it was). */
export const isBareApproval = (text: string): boolean => /^approved\.?$/iu.test(text.trim());
const APPROVAL_WHAT = { plan: "the plan", requirements: "the requirements", design: "the design", pull_request: "the pull request" } as const;
/** What a bare "Approved" line was, from the task's decisions: "You approved the requirements", for the decision nearest in time (within ten minutes); "A decision was approved." when none is known. */
export function approvalWords(at: string, entries: ReadonlyArray<{ kind: string; at: string; what?: string; outcome?: string }>): string {
 const time = Date.parse(at);
 let best: { what: string; gap: number } | undefined;
 for (const entry of entries) {
  if (entry.kind !== "approval" || entry.outcome !== "approved" || entry.what === undefined || !Object.hasOwn(APPROVAL_WHAT, entry.what)) continue;
  const gap = Math.abs(Date.parse(entry.at) - time);
  if (!Number.isNaN(gap) && gap <= 600_000 && (best === undefined || gap < best.gap)) best = { what: entry.what, gap };
 }
 return best === undefined ? "A decision was approved." : "You approved " + APPROVAL_WHAT[best.what as keyof typeof APPROVAL_WHAT] + ".";
}

/** The parts of a message the feed draws: `messageParts` without the plan's JSON, which only the Plan panel reads (`draftPlanOf`). */
export function shownParts(text: string): MessagePart[] { return messageParts(text).filter(part => !(part.kind === "folded" && part.label === PLAN_AS_DATA)); }
