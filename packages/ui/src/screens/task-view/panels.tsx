// ONE-PLAN 1210 (PLAN.md 7.6 and Appendix C.4): the task page's four tabs. Change first (what was asked, what changed, large before and after pictures, then the files, in the app with GitHub as the
// fallback), then Proof (requirements with their evidence, checks with passes folded and failures open, and the honest "Not checked" list), the Plan, and Activity last (step sentences only).
// Everything is drawn from Code's task view, except what the view points at: the plan document, the diff pages and the activity steps, each read through its existing route.
import { useState, type ReactNode } from "react";
import { Anchor, Box, Flex, List, Stack, Text } from "@mantine/core";
import type { OneTaskView, ProofCheck, ProofSummary } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { useTaskPlan } from "../../api/work.js";
import { RequestedDiff } from "../session/ChangesTab.js";
import { PlanBody } from "../session/stream/PlanPanel.js";
import { useSessionActivity } from "../session/ActivityPanel.js";
import { stepWords } from "../session/stream/rail-words.js";
import { ActionButton, Gaps, ReqRow, type Presser } from "./parts.js";
import { RULE, gridCols, linkProps, tabular, useBelow, useSafeLink } from "./links.js";
import { PicturePair } from "./pictures.js";
import { CHECK_WORDS, agoWords, checkCounts, isOverrideLine, isSubNumber, proofFigures, proofSummaryWords, requirementNumber } from "./words.js";
import { SANDBOX_NOTE, requirementResult, usedSandboxAccounts } from "./proof-how.js";

const ASKED_SHOWN = 600;
const ext = { target: "_blank", rel: "noopener noreferrer", ...linkProps } as const;
const Label = ({ children }: { children: ReactNode }) => <Text span size="xs" c="dimmed" miw={64} display="inline-block">{children}</Text>;
/** A section heading of a panel: 14 px 600, with a quiet note beside it. */
const H3 = ({ children, note }: { children: ReactNode; note?: ReactNode }) => <Flex component="h3" wrap="wrap" align="baseline" rowGap={4} columnGap={12} m="8px 0 0" fz="sm" fw={600}>{children}{note !== undefined && <Text span fw={400} size="xs" c="dimmed" style={tabular}>{note}</Text>}</Flex>;

/** The request word for word, shortened only on screen with the rest one click away. */
function Asked({ text }: { text: string }) {
 const [all, setAll] = useState(false), long = text.length > ASKED_SHOWN;
 return <div><Label>Asked</Label>
  <Text inherit component="blockquote" m="4px 0 0" p="8px 12px" bg="var(--rv-bg-sunken)" style={{ borderLeft: "2px solid var(--rv-border-strong)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={long && !all ? text.slice(0, ASKED_SHOWN) + "…" : text} /></Text>
  {long && <Anchor component="button" type="button" mih={24} {...linkProps} aria-expanded={all} onClick={() => { setAll(!all); }}>{all ? "Show less" : "Show all"}</Anchor>}
 </div>;
}

/** One pull request's files: in the app (Cloud's diff route), opened on demand; GitHub is always one click away when the app cannot show them. */
function PullRequestFiles({ sessionId, pr }: { sessionId: string; pr: OneTaskView["prs"][number] }) {
 const [open, setOpen] = useState(false), link = useSafeLink(), github = link(pr.url);
 return <Box pt={8} style={{ borderTop: RULE }}>
  <Flex wrap="wrap" justify="space-between" gap={8}>
   <Anchor component="button" type="button" mih={24} {...linkProps} aria-expanded={open} onClick={() => { setOpen(!open); }}>{open ? "▾" : "▸"} Files in <VisibleText text={pr.repo} /> #{pr.number}</Anchor>
   {github !== undefined && <Anchor href={github + "/files"} {...ext}>Open the diff on GitHub ↗</Anchor>}
  </Flex>
  {open && <Box mt={8} style={{ overflowX: "auto" }}><RequestedDiff sessionId={sessionId} repository={pr.repo} number={pr.number} /></Box>}
 </Box>;
}

const PR_WORDS = { draft: "draft", open: "open", merged: "merged", closed: "closed" } as const;

export function ChangePanel({ view, sessionId, onPicture }: { view: OneTaskView; sessionId: string; onPicture: (index: number) => void }) {
 const link = useSafeLink(), phone = useBelow(640), changed = view.proof.candidate;
 return <Stack gap={12} pt={12} data-testid="task-view-change">
  <Asked text={view.asked} />
  <Flex wrap="wrap" align="baseline" rowGap={8} columnGap={12}>
   <Label>Changed</Label>
   <span style={tabular}>{changed === undefined || changed.files === 0 ? (view.outcome === "answered" ? "No code changed." : "Nothing changed yet.") : `${String(changed.files)} ${changed.files === 1 ? "file" : "files"} +${String(changed.plus)} −${String(changed.minus)}`}</span>
   <Flex component="span" wrap="wrap" rowGap={4} columnGap={16} ml={phone ? 0 : "auto"}>{view.prs.map(pr => { const href = link(pr.url);return <span key={pr.repo + pr.number}>{href === undefined ? <>Pull request #{pr.number}</> : <Anchor href={href} {...ext}>Pull request #{pr.number} on GitHub ↗</Anchor>} <Text span inherit c="dimmed">({PR_WORDS[pr.state]}{view.prs.length > 1 ? <>, <VisibleText text={pr.repo} /></> : null})</Text></span>; })}</Flex>
  </Flex>
  {view.proof.pictures.map((picture, index) => <PicturePair key={index} picture={picture} taskId={view.id} index={index} onOpen={onPicture} />)}
  {view.prs.map(pr => <PullRequestFiles key={pr.repo + pr.number} sessionId={sessionId} pr={pr} />)}
  {changed !== undefined && changed.setupFilesExcluded > 0 && <Text inherit component="p" c="dimmed" data-testid="task-view-setup-excluded">Setup changed {changed.setupFilesExcluded} {changed.setupFilesExcluded === 1 ? "file" : "files"}. Not part of this change.</Text>}
 </Stack>;
}

/** One check: its plain name and result; the reason and the command behind a fold, the log a link. */
function CheckRow({ check, taskId }: { check: ProofCheck; taskId: string }) {
 const link = useSafeLink(taskId), log = link(check.link);
 return <Flex component="li" wrap="wrap" align="baseline" rowGap={4} columnGap={12} py={6} style={{ borderBottom: RULE }} data-result={check.result}>
  <Box component="span" flex="2 1 0" miw={120} style={{ overflowWrap: "anywhere" }}><VisibleText text={check.name} /></Box>
  <Text span inherit fw={600} w={120} flex="none" c={check.result === "fail" ? "var(--rv-status-failed)" : check.result === "pass" ? "var(--rv-status-done)" : "var(--rv-text)"}>{CHECK_WORDS[check.result]}</Text>
  <Text span inherit c="dimmed" flex="2 1 0" miw={120}>{check.reason !== undefined && <VisibleText text={check.reason} />}</Text>
  <Box component="span" w={56} flex="none">{log !== undefined && <Anchor href={log} {...ext}>log ↗</Anchor>}</Box>
  {check.command !== undefined && <Box component="details" w="100%"><Text component="summary" size="xs" c="dimmed" mih={24} style={{ cursor: "pointer" }}>Command</Text><Text inherit component="code" display="block" ff="monospace" p="6px 8px" bg="var(--rv-bg-sunken)" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", borderRadius: 4 }}><VisibleText text={check.command} /></Text></Box>}
 </Flex>;
}

const STATE_MARK = { proven: "\u2713", not_proven: "\u2212", could_not_check: "?", failed: "\u2715" } as const;
const STATE_COLOR = { proven: "var(--rv-status-done)", not_proven: "var(--rv-status-needs-you)", could_not_check: "var(--rv-text-muted)", failed: "var(--rv-status-failed)" } as const;
/** The result cell: the state's mark and word (how it was proven, for a proven requirement) and, after it, the one sentence that is its reason: Code's own, or for a requirement with a picture and no check the sentence that says so. */
function RequirementResult({ requirement }: { requirement: ProofSummary["requirements"][number] }) {
 const result = requirementResult(requirement);
 return <Flex columnGap={6}><Text span inherit fw={700} w="1em" ta="center" c={STATE_COLOR[result.state]} aria-hidden="true">{STATE_MARK[result.state]}</Text><span><Text span inherit fw={600} c={STATE_COLOR[result.state]}>{result.word}</Text>{result.sentence !== undefined && <span data-testid="requirement-why">{result.word.endsWith(")") || result.word === "Proven" ? " " : ": "}<VisibleText text={result.sentence} /></span>}</span></Flex>;
}

/** The Proof tab, top to bottom (mocks 06, 09, 11): the summary box (one sentence of counts, four figures, each requirement with its state and its reason), the before and after pictures large, the checks, what is not covered. */
export function ProofPanel({ view, presser, onWords, onPicture }: { view: OneTaskView; presser: Presser; onWords: () => void; onPicture: (index: number) => void }) {
 const proof: ProofSummary = view.proof, link = useSafeLink(view.id), phone = useBelow(640), narrow = useBelow(900);
 const trouble = proof.checks.filter(check => check.result !== "pass"), passed = proof.checks.filter(check => check.result === "pass");
 const summary = proofSummaryWords(proof), figures = proofFigures(proof, view.prs), rows = proof.requirements.map((item, index) => ({ item, number: requirementNumber(item, index) }));
 // A sub-requirement (a plan number with a dot) sits inside its parent's group, like the plan card's.
 const groups: Array<{ top: (typeof rows)[number]; subs: typeof rows }> = [];
 for (const row of rows) {
  const parent = isSubNumber(row.number) ? groups.find(group => row.number.startsWith(`${group.top.number}.`)) : undefined;
  if (parent === undefined) groups.push({ top: row, subs: [] });
  else parent.subs.push(row);
 }
 const line = (row: (typeof rows)[number], sub: boolean) => <ReqRow key={row.item.id} ratios={[1.2, 1.4, 0.8]} num={row.number} sub={sub} cellRole="cell" role="row" data-status={row.item.status} data-state={requirementResult(row.item).state}>
  <VisibleText text={row.item.text} />
  <RequirementResult requirement={row.item} />
  <Stack gap={2}>{row.item.evidence.length === 0 ? <Text span inherit c="dimmed">None</Text> : row.item.evidence.map((evidence, at) => { const href = link(evidence.link);return <span key={at}>{href === undefined ? <VisibleText text={evidence.label} /> : <Anchor href={href} {...ext}><VisibleText text={evidence.label} /></Anchor>}</span>; })}</Stack>
 </ReqRow>;
 return <Stack gap={16} pt={12} data-testid="task-view-proof">
  <Stack component="section" gap={12} p={phone ? 12 : "16px 20px"} bg="var(--rv-bg-raised)" bd={RULE} bdrs="md" aria-label="Proof summary" data-testid="proof-summary">
   <Text component="h3" fz={15} fw={600} lh={1.4} data-testid={summary !== undefined ? "proof-summary-words" : undefined}>{summary ?? (proof.requirements.length === 0 ? "Nothing is proven yet." : "")}</Text>
   {proof.summary !== undefined ? <Text inherit component="p" c="dimmed" data-testid="proof-safe"><VisibleText text={[proof.summary.safe, proof.summary.changed].filter(part => part !== undefined).join(" ")} /></Text>
    : view.proofHere !== "" && <Text inherit component="p" c="dimmed"><VisibleText text={view.proofHere} /></Text>}
   {figures.length > 0 && <Box component="ul" m={0} py={12} px={0} data-testid="proof-figures" style={{ ...gridCols(narrow ? 2 : 4), gap: 12, listStyle: "none", borderTop: RULE, borderBottom: RULE, ...tabular }}>{figures.map(figure => <Stack component="li" key={figure.key} gap={0}><Text component="strong" size="md" fw={700}>{figure.big}</Text><Text span size="xs" c="dimmed">{figure.small}</Text></Stack>)}</Box>}
   {groups.length > 0 && <>
    <H3 note="the result, and the reason for it">Each requirement</H3>
    <Box fz="sm" role="table" aria-label="What was asked, and the evidence for each part">
     <ReqRow head ratios={[1.2, 1.4, 0.8]} num="Number" cellRole="columnheader" role="row"><span>Requirement</span><span>Result and reason</span><span>Evidence</span></ReqRow>
     {groups.map(group => <Stack key={group.top.item.id} gap={8} py={10} style={{ borderBottom: RULE }} role="rowgroup">{line(group.top, false)}{group.subs.map(sub => line(sub, true))}</Stack>)}
    </Box>
   </>}
   {usedSandboxAccounts(proof) && <Text inherit component="p" c="dimmed" data-testid="task-view-sandbox-note">{SANDBOX_NOTE}</Text>}
  </Stack>
  {proof.pictures.length > 0 && <section aria-label="Before and after" data-testid="proof-pictures">
   <H3 note={`${String(proof.pictures.length)} ${proof.pictures.length === 1 ? "page" : "pages"}, shown large. Click one to open it full size.`}>Before and after</H3>
   {proof.pictures.map((picture, index) => <PicturePair key={index} picture={picture} taskId={view.id} index={index} onOpen={onPicture} />)}
  </section>}
  <H3 note={`${checkCounts(proof.checks)}${proof.checks.length > 0 ? ". Commands are folded." : ""}`}>Checks</H3>
  {proof.checks.length === 0 ? <Text inherit component="p" c="dimmed">No checks have run yet.</Text> : <>
   {trouble.length > 0 && <Box component="ul" m={0} p={0} fz="xs" style={{ listStyle: "none" }}>{trouble.map((check, index) => <CheckRow key={index} check={check} taskId={view.id} />)}</Box>}
   {passed.length > 0 && <details><Text component="summary" size="xs" c="dimmed" mih={24} style={{ cursor: "pointer" }}>Passed checks ({passed.length})</Text><Box component="ul" m={0} p={0} fz="xs" style={{ listStyle: "none" }}>{passed.map((check, index) => <CheckRow key={index} check={check} taskId={view.id} />)}</Box></details>}
  </>}
  <H3>Not covered</H3>
  {proof.notChecked.length === 0 ? <Text inherit component="p" c="dimmed">Nothing left unchecked was recorded.</Text> : <Gaps lines={proof.notChecked.map(gap => <>
   <VisibleText text={gap.what} /> <Text span inherit c="dimmed">(<VisibleText text={gap.why} />)</Text>
   {gap.fix !== undefined && <ActionButton action={gap.fix} presser={presser} primary={false} onWords={onWords} />}
  </>)} />}
 </Stack>;
}

export function PlanPanel({ taskId }: { taskId: string }) {
 const read = useTaskPlan(taskId);
 if (read.isPending) return <Text inherit component="p" c="dimmed" role="status">Loading the plan…</Text>;
 if (read.isError) return <Text inherit component="p" c="dimmed">There is no plan to show for this task.</Text>;
 return <Stack gap={12} pt={12} data-testid="task-view-plan"><PlanBody plan={read.data} readOnly /></Stack>;
}

const STEP_STATUS: Record<string, string> = { succeeded: "done", completed: "done", complete: "done", done: "done", failed: "didn't finish", interrupted: "didn't finish", running: "running", queued: "waiting", cancelled: "stopped" };
const stepStatus = (status: string): string => STEP_STATUS[status.trim().toLowerCase()] ?? status.trim().toLowerCase();

/** Activity, last: Rovara's step sentences only, newest last. Tool lines and prompts are not shown here (7.6). */
export function ActivityPanel({ sessionId, visible }: { sessionId: string; visible: boolean }) {
 const activity = useSessionActivity(sessionId, visible);
 const steps = activity.items.filter(item => item.kind === "step" || ((item.kind === "note" || item.kind === "status") && isOverrideLine(item.text)));
 if (activity.state.load === "loading" && steps.length === 0) return <Text inherit component="p" c="dimmed" role="status">Loading the activity…</Text>;
 if (steps.length === 0) return <Text inherit component="p" c="dimmed">No steps yet.</Text>;
 return <List type="ordered" size="xs" withPadding mt={12} spacing={4} data-testid="task-view-activity">{steps.map((item, index) => item.kind !== "step" ? ("text" in item && <List.Item key={index} data-testid="task-view-override-line"><VisibleText text={item.text} /><Text span inherit c="dimmed"> {agoWords(item.at)}</Text></List.Item>) : <List.Item key={index}>
  <span><VisibleText text={stepWords(item.label)} /></span>{item.status !== undefined && <Text span inherit c="dimmed"> · {stepStatus(item.status)}</Text>}<Text span inherit c="dimmed"> {agoWords(item.at)}</Text>
 </List.Item>)}</List>;
}
