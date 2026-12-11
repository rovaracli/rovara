// "Model for each step" (mocks 12-11 frame 10): four rows with the names used everywhere, Plan, Build, Check and Review, each with its own picker. Understanding the task is part of Plan and the security review is
// part of Review, so neither has a row. A step with no pick says "Pick a model" and names the model tasks use until one is picked. The picks save with the card's one Save (setup/StepModelsCard useStepChanges):
// the same requests, revision checks and refusals as the "Change a model" dialog.
import { useContext } from "react";
import { NativeSelect, Stack, Text } from "@mantine/core";
import { ALSO_USED_FOR, type AgentModelsRead, type StepModelRead } from "../../../api/agent-models.js";
import { Button } from "../../../design/Button.js";
import { DataTable, type Column } from "../../../design/DataTable.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { STEP_HAPPENS, STEP_NAMES, stepOfStage, type StepName } from "../../../text/step-names.js";
import { ModelNames, type useModelScope } from "../../setup/model-scope.js";
import { SAME, STEP_MODELS_WORDS, useStepChanges } from "../../setup/StepModelsCard.js";

/** The stage whose picker stands for the row (Code applies a pick for it to its companion: Understand with Plan, the security review with the code review). */
const MAIN: Readonly<Record<StepName, string>> = { Plan: "plan", Build: "build", Check: "check", Review: "code_review" };
/** The step each of Code's stage ids belongs to today (the pull request feedback stage is part of Build's work). */
const stepOf = (stage: string): StepName | undefined => stage === "pull_request" ? "Build" : stepOfStage(stage);
const EXTRA_LABEL: Readonly<Record<string, string>> = { plan_check: "Plan check", pull_request: "Pull request feedback" };
const COMPANION = new Set(["understand", "security_review"]);

/** The rows: for each step name, the stage reads Code sent that belong to it (the companions that share a pick are not rows of their own). Exported for the tests. */
export function stepRows(data: AgentModelsRead): Array<{ step: StepName; main: StepModelRead | undefined; extras: StepModelRead[] }> {
 return STEP_NAMES.map(step => {
  const mine = data.steps.filter(read => stepOf(read.stage) === step && !COMPANION.has(read.stage));
  const main = mine.find(read => read.stage === MAIN[step]) ?? (mine.length > 0 ? mine[0] : undefined);
  return { step, main, extras: mine.filter(read => read !== main) };
 });
}

type Row = ReturnType<typeof stepRows>[number];
const MODEL_SELECT_WIDTH = 320;

export function StepModelRows({ data, reload, scope }: { data: AgentModelsRead; reload: () => void; scope: ReturnType<typeof useModelScope> }) {
 const names = useContext(ModelNames), { busy, notice, valueOf, pick, changed, save } = useStepChanges({ data, reload, scope });
 const W = STEP_MODELS_WORDS;
 const picker = (read: StepModelRead, label: string, shown = false) => {
  const now = read.refused || read.effective === null ? null : names(read.effective.model);
  const stale = read.setting !== null && !data.offered.includes(read.setting) ? [{ value: read.setting, label: `${names(read.setting)} (no longer offered)`, disabled: true }] : [];
  return <Stack gap={4} key={read.stage} data-testid={`step-pick-${read.stage}`}>
   {shown && <Text size="sm" fw={600}>{label}</Text>}
   <NativeSelect aria-label={label} w={MODEL_SELECT_WIDTH} maw="100%" value={valueOf(read.stage)} disabled={busy || !data.canChange} onChange={event => { pick(read.stage, event.currentTarget.value); }}
    data={[{ value: SAME, label: "Pick a model" }, ...data.offered.map(id => ({ value: id, label: names(id) })), ...stale]} />
   {valueOf(read.stage) === SAME && !read.refused && read.effective !== null && <Text size="sm" c="var(--rv-status-needs-you)" data-testid={`step-until-${read.stage}`}>Until you pick, tasks use Rovara&apos;s choice: <VisibleText text={now ?? ""} />.</Text>}
   {read.refused && <Text size="sm" c="var(--rv-status-needs-you)" role="alert">{W.refused}</Text>}
   {read.stage !== MAIN.Plan && ALSO_USED_FOR[read.stage] !== undefined && <Text size="sm" c="dimmed">Also used for {ALSO_USED_FOR[read.stage]}.</Text>}
  </Stack>;
 };
 const columns: readonly Column<Row>[] = [
  { key: "step", title: "Step", render: row => <b>{row.step}</b> },
  { key: "what", title: "What happens in it", render: row => STEP_HAPPENS[row.step] },
  { key: "model", title: "Model", render: row => row.main === undefined ? <Text size="sm" c="dimmed">Rovara chooses the model for this step. It can&apos;t be changed here yet.</Text> : <Stack gap="xs" data-block="">{picker(row.main, row.step)}{row.extras.map(extra => picker(extra, EXTRA_LABEL[extra.stage] ?? extra.stage, true))}</Stack> },
 ];
 return <>
  <DataTable caption="Model for each step" columns={columns} rows={stepRows(data)} rowKey={row => row.step} />
  <Text size="sm" c="dimmed" mt="sm">Each step has a picker. Understanding the task is part of Plan and the security review is part of Review, so neither is a separate row.</Text>
  {!data.canChange && <p data-testid="step-models-read-only">{W.readOnly}</p>}
  {notice !== undefined && <p role={notice.ok ? "status" : "alert"} data-testid={notice.ok ? "step-models-saved" : "step-models-error"}><VisibleText text={notice.text} /></p>}
  {data.canChange && changed.length > 0 && notice === undefined && <p role="status" data-testid="step-models-unsaved">{W.unsaved}</p>}
  {data.canChange && <Button variant="primary" busy={busy} disabled={changed.length === 0} onClick={() => { void save(); }}>{W.save}</Button>}
 </>;
}
