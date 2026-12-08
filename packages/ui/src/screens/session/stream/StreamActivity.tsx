import { useId, useState, type ReactNode } from "react";
import { Box, Button, Text } from "@mantine/core";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { SafeMarkdown } from "../../../design/SafeMarkdown.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { viewerTime } from "../../../design/viewer-time.js";
import { activityErrorWords } from "../../../text/failure-words.js";
import { isTechnicalNote, plainAgentWords, plainNote, promptWords, shownParts, stepWords } from "./rail-words.js";
import { StepStatusText } from "../SetupFailureNotice.js";
import { ToolCallLine } from "./ToolCallLine.js";
import { foldedText, TECHNICAL_DETAIL, TECHNICAL_NOTE } from "./critic-text.js";
import { metaHeader, metaLabel, type MetaItem } from "./meta-groups.js";
import { steerLead, type SteerLookup } from "./steer-lines.js";

/** Where the agent's long or technical text sits, folded, in the stream. */
const FOLD = "rv-stream-fold";
const clock = (at: string): string => (Number.isNaN(new Date(at).getTime()) ? "" : viewerTime(at, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));

/** The short time every visible time of the page uses ("05:01"); the seconds stay on hover and in the list of each time (G1205-201). */
const shortClock = (at: string): string => (Number.isNaN(new Date(at).getTime()) ? "" : viewerTime(at, { hour: "2-digit", minute: "2-digit", hour12: false }));

/**
 * One line of the agent's own work in the session stream, Cursor style: a step is a small grey heading, the agent's words read as prose (its markdown drawn safely),
 * its thinking and what it was given stay folded, and a tool call is one plain line ("Edited README.md") whose arguments and result sit behind a Details toggle. Every text came from the model or the
 * repository and is shown as text (markdown without HTML, no images, safe links only). The time is on hover, not on every line.
 */
export function StreamActivityItem({ item, critic = false, retried = false, reviewOver = false, stepFailed = false, times = 1, steers, tries }: { item: SessionActivityItem; critic?: boolean; retried?: boolean; reviewOver?: boolean; stepFailed?: boolean; /** How many identical slips of a tool in this step this one line stands for. */ times?: number; /** Finds a person's own message to the agent among the user messages. */ steers?: SteerLookup; /** On a stage heading that ran more than once: which try this one stands for ("2nd try, after the plan was re-written"). */ tries?: string }) {
 const time = clock(item.at), title = time === "" ? undefined : time, steer = item.kind === "message" && item.role === "user" ? steers?.(item.text) : undefined, folded = steer === undefined ? foldedText(item, critic) : undefined;
 if (steer !== undefined) return <li className={FOLD} data-kind="steer" title={title}><strong><VisibleText text={steerLead(steer)} /></strong> <span><VisibleText text={steer.text} /></span></li>;
 if (folded !== undefined) return <li className={FOLD} data-kind={item.kind} title={title}><VisibleText text={folded.summary} /><details className={FOLD}><summary>{TECHNICAL_DETAIL}</summary><pre><VisibleText text={folded.detail} /></pre></details></li>;
 switch (item.kind) {
  case "step": return <li className="rv-stream-step" data-kind="step" title={title}><VisibleText text={stepWords(item.label)} />{item.status !== undefined && <span> · <StepStatusText label={item.label} status={item.status} /></span>}{tries !== undefined && <span> ({tries})</span>}</li>;
  case "message":
   if (item.role === "user") return <li className={FOLD} data-kind="given" title={title}><VisibleText text={promptWords(item.text)} /><details className={FOLD}><summary>{TECHNICAL_DETAIL}</summary><pre><VisibleText text={item.text} /></pre></details></li>;
   // A message that is only the plan's JSON (the draft the Plan panel shows) has nothing left to say here.
   if (shownParts(item.text).length === 0 && (item.thinking === undefined || item.thinking === "")) return null;
   return <li className="rv-stream-say" data-kind="message" title={title}>
    {item.thinking !== undefined && item.thinking !== "" && <details className={FOLD}><summary>Thought</summary><pre><VisibleText text={plainAgentWords(item.thinking)} /></pre></details>}
    {item.text !== "" && shownParts(item.text).map((part, index) => part.kind === "prose" ? <SafeMarkdown key={index} markdown={part.text} />
     : <details key={index} className={FOLD}><summary>{part.label}</summary><pre><VisibleText text={part.text} /></pre></details>)}
   </li>;
  case "tool": return <li className="rv-stream-tool" data-kind="tool" data-status={item.status} title={title}><ToolCallLine item={item} retried={retried} stepFailed={stepFailed} times={times} /></li>;
  default: return item.kind === "note" && isTechnicalNote(item.text)
   ? <li className={FOLD} data-kind="note" title={title}><details><summary>{TECHNICAL_NOTE}</summary><pre><VisibleText text={item.text} /></pre></details></li>
   : <li className="rv-stream-note" data-kind={item.kind} title={title}><VisibleText text={item.kind === "note" ? plainNote(item.text, reviewOver) : item.kind === "error" ? activityErrorWords(item.text) : item.text} /></li>;
 }
}

/** A stage's instructions and technical notes under one quiet header, so the same labels are not repeated between its steps. */
export function StreamMetaGroup({ items }: { items: readonly MetaItem[] }) {
 return <li className={FOLD} data-kind="meta"><details><summary>{metaHeader(items.length)}</summary>
  {items.map((item, index) => <div key={item.sequence + ":" + item.kind}>{items.findIndex(other => metaLabel(other) === metaLabel(item)) === index && <Text size="xs" c="dimmed">{metaLabel(item)}</Text>}<pre><VisibleText text={item.kind === "message" ? plainAgentWords(item.text) : item.text} /></pre></div>)}
 </details></li>;
}

/** A run of the agent's prose, tool calls and instructions under one quiet header, closed until pressed (G1204-69). */
export function StreamBehindGroup({ count, children }: { count: number; children: ReactNode }) {
 return <li className={FOLD} data-kind="behind"><details><summary>{metaHeader(count)}</summary>
  <ol style={{ listStyle: "none", margin: "var(--rv-space-2) 0 0", padding: "0 0 0 var(--rv-space-3)", borderInlineStart: "2px solid var(--rv-border)", display: "grid", gap: "var(--rv-space-2)" }}>{children}</ol>
 </details></li>;
}

/**
 * A line Rovara wrote that the stage said more than once, as one line with how many times and the latest time; each time it was said stays under a button, closed until pressed.
 * The button says what it does, is announced as expanded or collapsed, and reads the count out ("Show each time (4 times)"). The open state is the component's own, so a new repeat arriving keeps it.
 */
export function StreamRepeatedLine({ text, times, occurrences }: { text: string; times: number; occurrences: ReadonlyArray<{ at: string; node: ReactNode }> }) {
 const [open, setOpen] = useState(false), id = useId(), latestAt = occurrences[occurrences.length - 1]!.at, latest = shortClock(latestAt), full = clock(latestAt), label = open ? "Hide each time" : "Show each time";
 return <Text component="li" size="sm" c="dimmed" mt="sm" data-kind="repeat" data-times={times} title={full === "" ? undefined : full}><VisibleText text={text} /> <span>({times} times)</span>{latest !== "" && <> <Text component="time" size="xs" c="dimmed" ml="xs" style={{ display: "inline" }}>{latest}</Text></>}
  <Box><Button variant="subtle" size="compact-xs" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={label + " (" + String(times) + " times)"} onClick={() => { setOpen(value => !value); }}>{label}</Button></Box>
  {open && <ol id={id} data-testid="repeat-occurrences" style={{ listStyle: "none", margin: "var(--rv-space-2) 0 0", padding: "0 0 0 var(--rv-space-3)", borderInlineStart: "2px solid var(--rv-border)", display: "grid", gap: "var(--rv-space-2)" }}>
   {occurrences.map((occurrence, index) => <li key={index} data-kind="occurrence"><Text component="time" size="xs" c="dimmed">{clock(occurrence.at)}</Text><ol style={{ listStyle: "none", margin: 0, padding: 0 }}>{occurrence.node}</ol></li>)}
  </ol>}
 </Text>;
}
