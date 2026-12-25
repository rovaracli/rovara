// ONE-PLAN 1210 (PLAN.md 7.6 and Appendix C.4): the task page's four tabs. Change first (what was asked, what changed, large before and after pictures, then the files, in the app with GitHub as the
// fallback), then Proof (requirements with their evidence, checks with passes folded and failures open, and the honest "Not checked" list), the Plan, and Activity last (screens/task-view/activity.tsx: the step lines, or the full live stream).
// Everything is drawn from Code's task view, except what the view points at: the plan document, the diff pages and the activity steps, each read through its existing route.
import { candidateOf, useProofReceipts } from "./proof-visibility.js";
import { useEnvironment } from "../../environment.js";
import { trackFunnel } from "../../funnel.js";
import { useState, type ReactNode } from "react";
import { Anchor, Box, Flex, Stack, Text } from "@mantine/core";
import type { OneTaskView, ProofCheck, ProofSummary } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { useTaskPlan } from "../../api/work.js";
import { RequestedDiff } from "../session/ChangesTab.js";
import { PlanBody } from "../session/stream/PlanPanel.js";
import { ActionButton, Gaps, ReqRow, WhyFold, type Presser } from "./parts.js";
import { RULE, gridCols, linkProps, tabular, useBelow, useSafeLink } from "./links.js";
import { PicturePair } from "./pictures.js";
import { CHECK_WORDS, checkCounts, isSubNumber, proofFigures, proofSummaryWords, requirementNotes, requirementNumber } from "./words.js";
import { SANDBOX_NOTE, requirementResult, usedSandboxAccounts } from "./proof-how.js";
import { PromptChecksProof } from "./PromptChecks.js";
import { proofChecksOf } from "./prompt-checks.js";

const ASKED_SHOWN = 240, ASKED_LINES = 3;
const ext = { target: "_blank", rel: "noopener noreferrer", ...linkProps } as const;
const Label = ({ children }: { children: ReactNode }) => <Text span size="xs" c="dimmed" miw={64} display="inline-block">{children}</Text>;
/** A section heading of a panel: 14 px 600, with a quiet note beside it. */
const H3 = ({ children, note }: { children: ReactNode; note?: ReactNode }) => <Flex component="h3" wrap="wrap" align="baseline" rowGap={4} columnGap={12} m="8px 0 0" fz="sm" fw={600}>{children}{note !== undefined && <Text span fw={400} size="xs" c="dimmed" style={tabular}>{note}</Text>}</Flex>;

/** The request word for word, under the title where the decision is read: its first three lines, the rest one click away ("Show all"). Never shortened in what is kept, only on screen. */
export function AskedBlock({ text }: { text: string }) {
 const [all, setAll] = useState(false), long = text.length > ASKED_SHOWN || text.split("\n").length > ASKED_LINES;
 if (text.trim() === "") return null;
 return <Box data-testid="task-view-asked">
  <Text inherit component="blockquote" m={0} p="6px 12px" bg="var(--rv-bg-sunken)" {...(all ? {} : { lineClamp: ASKED_LINES })} style={{ borderLeft: "2px solid var(--rv-border-strong)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={text} /></Text>
  {long && <Anchor component="button" type="button" mih={24} {...linkProps} aria-expanded={all} onClick={() => { setAll(!all); }}>{all ? "Show less" : "Show all"}</Anchor>}
 </Box>;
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
function CheckRow({ check, taskId, index, revision }: { revision?: string | undefined; index: number; check: ProofCheck; taskId: string }) {
 const link = useSafeLink(taskId), log = link(check.link);
 return <Flex component="li" wrap="wrap" align="baseline" rowGap={4} columnGap={12} py={6} style={{ borderBottom: RULE }} data-proof-row={index} data-result={check.result}>
  <Box component="span" flex="2 1 0" miw={120} style={{ overflowWrap: "anywhere" }}><VisibleText text={check.name} /></Box>
  <Text span inherit fw={600} w={120} flex="none" c={check.result === "fail" ? "var(--rv-status-failed)" : check.result === "pass" ? "var(--rv-status-done)" : "var(--rv-text)"}>{CHECK_WORDS[check.result]}</Text>
  <Text span inherit c="dimmed" flex="2 1 0" miw={120}>{check.reason !== undefined && <VisibleText text={check.reason} />}</Text>
  <Box component="span" w={56} flex="none">{log !== undefined && <Anchor href={log} {...ext}>log ↗</Anchor>}</Box>
  {revision && check.command === undefined && (check.result === "pass" || check.result === "fail") && <Box component="details" w="100%">
   <Text component="summary" size="xs" c="dimmed" mih={24} style={{ cursor: "pointer" }}>View check details</Text>
   <Text size="xs">Candidate <code>{revision}</code> · {CHECK_WORDS[check.result]}. GitHub CI is reported separately.</Text>
  </Box>}
  {check.command !== undefined && <Box component="details" w="100%"><Text component="summary" size="xs" c="dimmed" mih={24} style={{ cursor: "pointer" }}>Command</Text><Text inherit component="code" display="block" ff="monospace" p="6px 8px" bg="var(--rv-bg-sunken)" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", borderRadius: 4 }}><VisibleText text={check.command} /></Text></Box>}
 </Flex>;
}

const STATE_MARK = { proven: "\u2713", not_proven: "\u2212", could_not_check: "?", failed: "\u2715", checking: "\u2026" } as const;
const STATE_COLOR = { proven: "var(--rv-status-done)", not_proven: "var(--rv-status-needs-you)", could_not_check: "var(--rv-text-muted)", failed: "var(--rv-status-failed)", checking: "var(--rv-text-muted)" } as const;
/** The result cell: the state's mark and word (how it was proven, for a proven requirement) and, after it, the one sentence that is its reason: Code's own, or for a requirement with a picture and no check the sentence that says so. */
function RequirementResult({ requirement }: { requirement: ProofSummary["requirements"][number] }) {
 const result = requirementResult(requirement);
 return <Flex columnGap={6}><Text span inherit fw={700} w="1em" ta="center" c={STATE_COLOR[result.state]} aria-hidden="true">{STATE_MARK[result.state]}</Text><span><Text span inherit fw={600} c={STATE_COLOR[result.state]}>{result.word}</Text>{result.sentence !== undefined && <span data-testid="requirement-why">{result.word.endsWith(")") || result.word === "Proven" ? " " : ": "}<VisibleText text={result.sentence} /></span>}{requirement.reviewerWords !== undefined && result.state !== "proven" && <WhyFold words={requirement.reviewerWords} />}</span></Flex>;
}

/** The Proof tab, top to bottom (mocks 06, 09, 11): the summary box (one sentence of counts, four figures, each requirement with its state and its reason), the before and after pictures large, the checks, what is not covered. */
export function ProofPanel({ view, presser, onWords, onPicture, sessionId }: { sessionId?: string | undefined; view: OneTaskView; presser: Presser; onWords: () => void; onPicture: (index: number) => void }) {
 const receiptRoot = useProofReceipts(view, sessionId), { publicEntry, publicHelp } = useEnvironment(), revision = publicEntry ? candidateOf(view) : undefined;
 const proof: ProofSummary = view.proof, link = useSafeLink(view.id), phone = useBelow(640), narrow = useBelow(900);
 const trouble = proof.checks.filter(check => check.result !== "pass"), passed = proof.checks.filter(check => check.result === "pass");
 const promptChecks = proofChecksOf(proof), summary = proofSummaryWords(proof), figures = proofFigures(proof, view.prs), rows = proof.requirements.map((item, index) => ({ item, number: requirementNumber(item, index) }));
 // A sub-requirement (a plan number with a dot) sits inside its parent's group, like the plan card's.
 const groups: Array<{ top: (typeof rows)[number]; subs: typeof rows }> = [];
 for (const row of rows) {
  const parent = isSubNumber(row.number) ? groups.find(group => row.number.startsWith(`${group.top.number}.`)) : undefined;
  if (parent === undefined) groups.push({ top: row, subs: [] });
  else parent.subs.push(row);
 }
 const line = (row: (typeof rows)[number], sub: boolean) => <ReqRow key={row.item.id} ratios={[1.2, 1.4, 0.8]} num={row.number} sub={sub} cellRole="cell" role="row" data-status={row.item.status} data-state={requirementResult(row.item).state}>
  <VisibleText text={row.item.text} />
  <Stack gap={2}><RequirementResult requirement={row.item} />{requirementNotes(row.item).map((note, at) => <Text key={at} size="xs" c="dimmed" data-testid="proof-requirement-note"><VisibleText text={note} /></Text>)}</Stack>
  <Stack gap={2}>{row.item.evidence.length === 0 ? <Text span inherit c="dimmed">None</Text> : row.item.evidence.map((evidence, at) => { const href = link(evidence.link);return <span key={at}>{href === undefined ? <VisibleText text={evidence.label} /> : <Anchor href={href} {...ext}><VisibleText text={evidence.label} /></Anchor>}</span>; })}</Stack>
 </ReqRow>;
 return <Stack ref={receiptRoot} gap={16} pt={12} data-testid="task-view-proof">
  {revision && <Text size="sm">Checked candidate <code>{revision}</code></Text>}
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
  {promptChecks !== undefined && <PromptChecksProof checks={promptChecks} project={view.project.name} actions={[view.stop?.action, view.action, ...view.secondary].filter((action): action is NonNullable<typeof action> => action !== undefined)} presser={presser} onWords={onWords} />}
  <H3 note={`${checkCounts(proof.checks)}${proof.checks.length > 0 ? ". Commands are folded." : ""}`}>Checks</H3>
  {proof.checks.length === 0 ? <Text inherit component="p" c="dimmed">No checks have run yet.</Text> : <>
   {trouble.length > 0 && <Box component="ul" m={0} p={0} fz="xs" style={{ listStyle: "none" }}>{trouble.map((check, index) => <CheckRow key={index} index={proof.checks.indexOf(check)} revision={revision} check={check} taskId={view.id} />)}</Box>}
   {passed.length > 0 && <details><Text component="summary" size="xs" c="dimmed" mih={24} style={{ cursor: "pointer" }}>Passed checks ({passed.length})</Text><Box component="ul" m={0} p={0} fz="xs" style={{ listStyle: "none" }}>{passed.map((check, index) => <CheckRow key={index} index={proof.checks.indexOf(check)} revision={revision} check={check} taskId={view.id} />)}</Box></details>}
  </>}
  {publicHelp && <Anchor size="sm" href="/docs/quickstart#proof" onClick={() => trackFunnel("support_opened")}>Get help reading Proof</Anchor>}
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
