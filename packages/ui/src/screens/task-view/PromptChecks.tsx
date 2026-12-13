// PROMPT-CHECKS-CLOUD 1213 (PROMPT-CHECKS-DESIGN-1213 section 4.2): the Proof tab's AI behaviour checks ("Old vs new prompt"), drawn from what Code sent and nothing else: each input with the old and the new answers side by side (three runs, paged),
// the judge's verdict and reason, Code's own judge line (with its same-vendor-family note), "These N inputs are a sample", and, when the check could not happen, Code's reason with Code's own moves ("Add a key", Retry). The plan card's inputs are NOT
// drawn here: they are the card's "Also approving" group of kind `prompt_checks`, edited through Code's `prompt_check.*` actions and the page's generic form. Answers and reasons are private (`withAnswers`): drawn only in the signed-in Proof tab,
// as plain escaped text. The parts are the page's own (rows, rules, banners, buttons).
import { useId, useState, type ReactNode } from "react";
import { Box, Flex, Stack, Text } from "@mantine/core";
import type { TaskViewAction } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ActionFor, Banner, type Presser } from "./parts.js";
import { RULE, tabular, useBelow } from "./links.js";
import { CHECKS_WORDS, checkActionsOf, isExactRule, type AnswerRun, type OutcomeTone, type ProofCheckCase, type ProofChecks, type SideResult } from "./prompt-checks.js";

const TONE_COLOR: Record<OutcomeTone, string> = { ok: "var(--rv-status-done)", bad: "var(--rv-status-failed)", attention: "var(--rv-status-needs-you)", idle: "var(--rv-text-muted)" };
const TONE_MARK: Record<OutcomeTone, string> = { ok: "\u2713", bad: "\u2715", attention: "!", idle: "\u2212" };
const quoted = (text: string): ReactNode => <Text component="q" inherit style={{ quotes: "\"\\201C\" \"\\201D\"", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}><VisibleText text={text} /></Text>;
const reqWords = (ids: readonly string[]): string => ids.map(id => `R${id.replace(/^r/iu, "")}`).join(", ");

/** The pass rules as one line: "Passes when: <rule>; <rule>", an exact rule marked (no judge). */
function RuleLine({ rules }: { rules: readonly string[] }) {
 return <Text inherit component="p" c="dimmed" m={0} data-testid="prompt-check-rules">{CHECKS_WORDS.passesWhen}: {rules.map((rule, at) => <span key={at}>{at > 0 && "; "}<VisibleText text={rule} />{isExactRule(rule) && <> ({CHECKS_WORDS.exactRule})</>}</span>)}</Text>;
}

/** One side's answer, paged through its runs: the answer as the model gave it, the verdict with the judge's reason beneath, and "run 1 of 3" with a button each way. */
function SideColumn({ title, side, testId }: { title: string; side: SideResult | undefined; testId: string }) {
 const [at, setAt] = useState(0), answers = side?.answers ?? [], last = Math.max(0, answers.length - 1), page = Math.min(at, last), shown: AnswerRun | undefined = answers[page];
 return <Stack gap={8} p={12} flex="1 1 0" miw={0} data-testid={testId} data-side={title}>
  <Flex justify="space-between" wrap="wrap" gap={8} align="baseline"><Text span fw={600}>{title}</Text>{side !== undefined && <Text span fw={600} style={tabular} data-testid={`${testId}-count`}>{side.passes} of {side.runs} pass</Text>}</Flex>
  {shown === undefined ? <Text inherit component="p" c="dimmed" m={0}>No answer was kept for this side.</Text> : <>
   <Text inherit component="p" m={0} p="8px 10px" bg="var(--rv-bg-sunken)" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", borderRadius: 4 }} data-testid={`${testId}-answer`}><VisibleText text={shown.text} /></Text>
   {shown.printed !== undefined && shown.printed !== shown.text && <Text inherit component="p" c="dimmed" m={0} size="xs" style={{ overflowWrap: "anywhere" }}>What your app returned: <VisibleText text={shown.printed} /></Text>}
   <Text inherit component="p" m={0} data-testid={`${testId}-verdict`} data-passed={shown.passed}><Text span inherit fw={700} c={shown.passed ? TONE_COLOR.ok : TONE_COLOR.bad}>{shown.reasons.length > 0 ? "Judge" : "Result"}: {shown.passed ? "PASS" : "FAIL"}.</Text> {shown.reasons.map((reason, index) => <span key={index}>{index > 0 && " "}<VisibleText text={reason} /></span>)}</Text>
   {answers.length > 1 && <Flex align="center" justify="flex-end" gap={8}>
    <Button variant="quiet" onClick={() => { setAt(Math.max(0, page - 1)); }} disabled={page === 0} aria-label={`${title}: previous run`} data-testid={`${testId}-prev`}>{"\u2039"}</Button>
    <Text span size="xs" c="dimmed" style={tabular} aria-live="polite" data-testid={`${testId}-run`}>run {page + 1} of {answers.length}</Text>
    <Button variant="quiet" onClick={() => { setAt(Math.min(last, page + 1)); }} disabled={page >= last} aria-label={`${title}: next run`} data-testid={`${testId}-next`}>{"\u203A"}</Button>
   </Flex>}
  </>}
 </Stack>;
}

/** One input of the Proof tab: a heading line with Code's result words and the pass counts, and, when it is open and Code sent the answers, the input, old and new side by side, and the rule. The first input that did not hold, or else the first, starts open. */
function ProofCase({ one, open, onToggle }: { one: ProofCheckCase; open: boolean; onToggle: () => void }) {
 const phone = useBelow(760), bodyId = useId(), counts = one.old !== undefined && one.new !== undefined ? `old ${String(one.old.passes)}/${String(one.old.runs)} · new ${String(one.new.passes)}/${String(one.new.runs)}` : undefined;
 const requirement = one.role === "guards" ? "must not break" : one.requirementIds.length === 0 ? "proves" : `proves ${reqWords(one.requirementIds)}`;
 const heading = <>
  <Text span inherit fw={600}>Input {one.number}</Text><Text span inherit c="dimmed">({requirement})</Text>
  {counts !== undefined && <Text span inherit c="dimmed" style={tabular}>{counts}</Text>}
  <Text span inherit fw={600} c={TONE_COLOR[one.tone]} ml="auto" data-testid="prompt-check-outcome"><span aria-hidden="true">{TONE_MARK[one.tone]} </span><VisibleText text={one.result} /></Text>
 </>;
 // Without answers (a reader who may not read the task's source) Code sends the result and the counts only: the row is a heading line, nothing to open.
 const hasBody = one.input !== undefined || one.old?.answers.length || one.new?.answers.length;
 return <Box style={{ borderBottom: RULE }} data-testid="prompt-check-result" data-case={one.id} data-role={one.role} data-tone={one.tone} data-compared={one.compared}>
  {hasBody ? <Flex component="button" type="button" onClick={onToggle} aria-expanded={open} aria-controls={bodyId} wrap="wrap" columnGap={12} rowGap={2} align="baseline" w="100%" p="8px 0" bg="transparent" bd={0} ta="left" c="inherit" ff="inherit" fz="inherit" style={{ cursor: "pointer" }}>
   <Text span inherit aria-hidden="true">{open ? "\u25BE" : "\u25B8"}</Text>{heading}
  </Flex> : <Flex wrap="wrap" columnGap={12} rowGap={2} align="baseline" p="8px 0">{heading}</Flex>}
  {hasBody && open && <Stack gap={8} pb={12} id={bodyId} data-testid="prompt-check-body">
   {one.input !== undefined && <Text inherit component="p" m={0}>{quoted(one.input)}</Text>}
   {one.compared ? <Flex direction={phone ? "column" : "row"} bd={RULE} bdrs="md" style={{ overflow: "hidden" }}>
    <SideColumn title={CHECKS_WORDS.old} side={one.old} testId={`prompt-check-${one.id}-old`} />
    <Box w={phone ? "auto" : 1} h={phone ? 1 : "auto"} bg="var(--rv-border)" flex="none" aria-hidden="true" />
    <SideColumn title={CHECKS_WORDS.new} side={one.new} testId={`prompt-check-${one.id}-new`} />
   </Flex> : <Text inherit component="p" c="dimmed" m={0} data-testid="prompt-check-not-compared"><VisibleText text={one.result} /></Text>}
   {one.rules.length > 0 && <RuleLine rules={one.rules} />}
  </Stack>}
 </Box>;
}

/** Code's own judge line ("judged by Claude Haiku 5.5 (a different AI company from your app's model)", or with the same-vendor-family note), printed as sent. */
function JudgeLine({ checks }: { checks: ProofChecks }) {
 if (checks.judgeLine === undefined) return null;
 return <Text inherit component="p" c="dimmed" m={0} data-testid="prompt-checks-judge" data-same-family={checks.sameFamily || undefined}><VisibleText text={checks.judgeLine.charAt(0).toUpperCase() + checks.judgeLine.slice(1)} />.</Text>;
}

/**
 * The Proof tab's AI behaviour checks (design 4.2): the heading with how many inputs, runs and where the calls ran, the judge, every input with its result (the first that did not hold opens), what changed in the model call and "These N inputs are a
 * sample". When the whole check could not happen the panel is one line with Code's reason and Code's own moves ("Add a key" for a missing key, Retry): never drawn as a failure. `actions` are the view's moves, by which Code's `actionIds` are found.
 */
export function PromptChecksProof({ checks, actions, project, presser, onWords }: { checks: ProofChecks; actions: readonly TaskViewAction[]; project: string; presser: Presser; onWords: () => void }) {
 const [opened, setOpened] = useState<Record<string, boolean>>({}), headingId = useId(), moves = checkActionsOf(checks.actionIds, actions, project);
 const firstOpen = checks.cases.find(one => one.compared && one.tone === "bad") ?? checks.cases[0], isOpen = (one: ProofCheckCase): boolean => opened[one.id] ?? one.id === firstOpen?.id;
 const runs = Math.max(0, ...checks.cases.map(one => one.new?.runs ?? one.old?.runs ?? 0));
 const head = <Text component="h3" id={headingId} fz="sm" fw={600} m="8px 0 0">{CHECKS_WORDS.heading}</Text>;
 if (checks.state !== "done") return <Stack gap={8} component="section" aria-labelledby={headingId} data-testid="prompt-checks-proof" data-state={checks.state}>
  <Flex wrap="wrap" align="baseline" columnGap={12} rowGap={4}>{head}
   <Text inherit component="p" m={0} c="var(--rv-status-needs-you)" fw={600} role="status" data-testid="prompt-checks-not-run">{checks.why === undefined ? "AI behaviour checks did not run." : <VisibleText text={checks.why} />}</Text></Flex>
  {moves.length > 0 && <Flex gap={12} wrap="wrap" data-testid="prompt-checks-moves">{moves.map(action => <ActionFor key={action.id} action={action} presser={presser} primary={false} onWords={onWords} />)}</Flex>}
 </Stack>;
 return <Stack gap={8} component="section" aria-labelledby={headingId} data-testid="prompt-checks-proof" data-state="done">
  <Flex wrap="wrap" align="baseline" columnGap={12} rowGap={4}>{head}
   <Text span size="xs" c="dimmed" style={tabular} data-testid="prompt-checks-counts">{checks.cases.length} {checks.cases.length === 1 ? "input" : "inputs"}{runs > 0 && <> · {runs} runs each</>}{checks.runsOn !== undefined && <> · runs on <VisibleText text={checks.runsOn} /></>}</Text></Flex>
  <JudgeLine checks={checks} />
  <Box data-testid="prompt-checks-cases" style={{ borderTop: RULE }}>{checks.cases.map(one => <ProofCase key={one.id} one={one} open={isOpen(one)} onToggle={() => { setOpened({ ...opened, [one.id]: !isOpen(one) }); }} />)}</Box>
  {checks.goldenFile !== undefined && checks.goldenFile !== "committed" && <Banner tone="neutral" testId="prompt-checks-golden">{(CHECKS_WORDS.goldenFile as Record<string, string>)[checks.goldenFile] ?? "The golden file the plan asked for is not as planned."}</Banner>}
  {checks.changed.length > 0 && <Text inherit component="p" c="dimmed" m={0} data-testid="prompt-checks-changed">{CHECKS_WORDS.changed}: <VisibleText text={checks.changed.join(", ")} /></Text>}
  {checks.cases.length > 0 && <Text inherit component="p" c="dimmed" m={0} data-testid="prompt-checks-sample"><VisibleText text={checks.sample ?? CHECKS_WORDS.sample(checks.cases.length)} /></Text>}
 </Stack>;
}
