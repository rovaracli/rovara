import type { SessionActivityItem } from "@agentx/contracts/web";
import { SafeMarkdown } from "../../../design/SafeMarkdown.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { viewerTime } from "../../../design/viewer-time.js";

/** A step's worker name as words: `plan_critic` reads "Plan critic". */
export function stepWords(label: string): string {
 const words = label.replace(/[_-]+/gu, " ").trim();
 return words === "" ? label : words.charAt(0).toUpperCase() + words.slice(1);
}
const firstLine = (text: string): string => text.split(/\r?\n/u).find(line => line.trim() !== "") ?? "";
/** The one argument a person reads a tool call by (its path, pattern, command or query), else the arguments' first line. */
export function toolTarget(args: string): string {
 try {
  const value = JSON.parse(args) as unknown;
  if (typeof value === "object" && value !== null) {
   const fields = value as Record<string, unknown>;
   for (const key of ["path", "file_path", "filePath", "pattern", "command", "cmd", "query", "url"]) if (typeof fields[key] === "string" && fields[key] !== "") return fields[key];
  }
 } catch { /* Not JSON: the first line reads as it is. */ }
 return firstLine(args);
}
/** A tool's name as a verb: `read` reads "Read", `submit_plan_check` reads "Submit plan check". */
const toolWords = (name: string): string => stepWords(name);
const took = (ms: number | undefined): string => (ms === undefined ? "" : ms < 1_000 ? `${String(Math.round(ms))} ms` : `${(ms / 1_000).toFixed(1)} s`);
const clock = (at: string): string => (Number.isNaN(new Date(at).getTime()) ? "" : viewerTime(at, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));

/**
 * One line of the agent's own work in the session stream, Cursor style: a step is a small grey heading, the agent's words read as prose (its markdown drawn safely),
 * its thinking and what it was given stay folded, and a tool call is one grey line that opens to its arguments and result. Every text came from the model or the
 * repository and is shown as text (markdown without HTML, no images, safe links only). The time is on hover, not on every line.
 */
export function StreamActivityItem({ item }: { item: SessionActivityItem }) {
 const time = clock(item.at), title = time === "" ? undefined : time;
 switch (item.kind) {
  case "step": return <li className="rv-stream-step" data-kind="step" title={title}><VisibleText text={stepWords(item.label)} />{item.status !== undefined && <span> · <VisibleText text={item.status.toLowerCase()} /></span>}</li>;
  case "message":
   if (item.role === "user") return <li className="rv-stream-fold" data-kind="given" title={title}><details><summary>Instructions given to the agent</summary><pre><VisibleText text={item.text} /></pre></details></li>;
   return <li className="rv-stream-say" data-kind="message" title={title}>
    {item.thinking !== undefined && item.thinking !== "" && <details className="rv-stream-fold"><summary>Thought</summary><pre><VisibleText text={item.thinking} /></pre></details>}
    {item.text !== "" && <SafeMarkdown markdown={item.text} />}
   </li>;
  case "tool": {
   const preview = toolTarget(item.args), status = item.status === "failed" ? "Failed" : item.status === "running" ? "Running" : "";
   return <li className="rv-stream-tool" data-kind="tool" data-status={item.status} title={title}><details>
    <summary><span className="rv-stream-tool-name"><VisibleText text={toolWords(item.name)} /></span>{preview !== "" && <span className="rv-stream-tool-args"><VisibleText text={preview} /></span>}<span className="rv-stream-tool-meta">{[status, took(item.durationMs)].filter(part => part !== "").join(" · ")}</span></summary>
    {item.args !== "" && <pre><VisibleText text={item.args} /></pre>}
    {item.result !== undefined && item.result !== "" && <><p className="rv-stream-tool-label">{item.status === "failed" ? "Error" : "Result"}</p><pre><VisibleText text={item.result} /></pre></>}
   </details></li>;
  }
  default: return <li className="rv-stream-note" data-kind={item.kind} title={title}><VisibleText text={item.text} /></li>;
 }
}
