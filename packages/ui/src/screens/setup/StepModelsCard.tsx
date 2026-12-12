// DEC 254zzz84 (1): the "AI models" card, under the company's model in setup's "AI and spending" step and in Company settings (the same component).
// Owners and admins pick a model for each part of a task (plan, coding, the reviews, ...) from the models the company is offered now, or leave a step on the
// company's model. Members see it read only. A change is a draft until "Save step models" (the same way the company and learning models save); each step saves against the revision the card read (Code refuses a stale one). No step-up (DEC 254zzz73).
// Every refusal shown is the server's own fixed sentence.
import { Fragment, useContext, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { AGENT_MODELS_PATH, ALSO_USED_FOR, STEP_GROUPS, notOfferedNote, priceText, readAgentModels, type AgentModelsRead } from "../../api/agent-models.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { Select } from "../../design/Select.js";
import { Skeleton } from "../../design/Skeleton.js";
import { LearningModelCard } from "../admin/ai-spending/LearningModelCard.js";
import { BACK_TO_DEFAULT, ModelNames, defaultModelText, modelScopeId, useModelScope } from "./model-scope.js";
import { VisibleText } from "../../design/VisibleText.js";

export const STEP_MODELS_WORDS = Object.freeze({
 title: "AI models for each step",
 intro: "Each part of a task can use its own model. A step following Rovara's default uses the company model.",
 same: "Rovara's default",
 readOnly: "Only a company owner or admin can change these. Ask one of them.",
 notYet: "Choosing a model for each step isn't available on this Rovara yet.",
 readError: "Couldn't load the step models. Try again.",
 saved: "Saved.",
 save: "Save step models",
 unsaved: "Not saved yet. Choose Save step models to apply your changes.",
 noPrice: "Price unavailable.",
 priceUnknown: "Price unknown - not counted against limits until reported",
 free: "Free, rate-limited, and the provider may keep or use your prompts.",
 tested: "Tested",
 refused: "Unavailable: no model your AI source offers can run this step now. Pick another model for it.",
});
const W = STEP_MODELS_WORDS;
// Not a model name (the gateway names never hold "@"), so it can never stand for one.
export const SAME = "@company";
/** The two steps that sit under another step's picker: the same names as the project's How we work page. */
const COMPANION_LABEL: Record<string, string> = { understand: "Understand", security_review: "Security review" };
/** Code applies a model choice to a whole edit group (Understand with Plan, Code review with Security review): each picker of a group says so, and a save moves both. */
const GROUP_PICKER_LABEL: Record<string, string> = { plan: "Plan", code_review: "Code review" };
/** The save button's bar: inline styles (the old rv-ai-spend-actions rules, which the legacy UI ratchet does not let this file grow): sticky at the foot of a full card, plain in a compact one. */
const SAVE_BAR_COMPACT = { display: "flex", flexWrap: "wrap", gap: "var(--rv-space-3)", alignItems: "center", paddingBlock: 0 } as const;
const SAVE_BAR = { ...SAVE_BAR_COMPACT, position: "sticky", bottom: 0, zIndex: 1, paddingBlock: "var(--rv-space-3)", background: "var(--rv-bg)", borderTop: "1px solid var(--rv-border)" } as const;
const alsoUsed = (stage: string): ReactNode => ALSO_USED_FOR[stage] === undefined ? null : <p style={{ margin: 0, color: "var(--rv-text-muted)", fontSize: "var(--rv-font-sm)" }} data-testid={`step-model-also-${stage}`}>Also used for {ALSO_USED_FOR[stage]}</p>;

/** `compact` (G2's "Change a model" dialog): only the choices, no intro, no read-only notes for answers or design review. Every handler is the same. */
export function StepModelsCard({ developerId, role, companyModel, orgId = "", compact = false }: { developerId: string; role: "owner" | "admin" | "member"; companyModel?: ReactNode; orgId?: string; compact?: boolean }) {
 return <ScopedStepModels key={modelScopeId(orgId, developerId, role)} {...{ developerId, role, companyModel, orgId, compact }} />;
}
function ScopedStepModels({ developerId, role, companyModel, orgId, compact }: { developerId: string; role: "owner" | "admin" | "member"; companyModel: ReactNode; orgId: string; compact: boolean }) {
 const scope = useModelScope("step-models", orgId, developerId, role), { api } = scope;
 const read = useQuery({ queryKey: scope.key, queryFn: () => api.get(AGENT_MODELS_PATH, { parse: readAgentModels }), gcTime: 0, refetchOnWindowFocus: false });
 const notYet = read.error instanceof ApiError && read.error.status === 501;
 return <section id="ai-models" className="rv-step-models" aria-label={W.title} data-testid="step-models">
  {!compact && <><h2>{W.title}</h2><p>{W.intro}</p></>}
  <section id="company-model" aria-label="Company model setting"><h3>Company model</h3>{companyModel}</section>
  {read.isPending ? <Skeleton label="Loading the step models" />
   : read.isError ? <><p role="alert" data-testid="step-models-read-error">{notYet ? W.notYet : W.readError}</p>{!notYet && <Button onClick={() => { void read.refetch(); }}>Try again</Button>}</>
   : <Steps scope={scope} compact={compact} data={{ ...read.data, canChange: role !== "member" && read.data.canChange }} reload={() => { void read.refetch(); }} />}
  {!read.isSuccess && !compact && <DesignReviewRow />}
  <LearningModelCard orgId={orgId} developerId={developerId} role={role} compact={compact} />
  {!compact && <section id="answers-model" aria-label="Answers and Slack chat" data-testid="answers-model-row"><h3>Answers and Slack chat</h3><p>Managed by this Rovara. Read only. Used for answers, start routing and Slack chat/message routing. The install's answers model is independent of the company task model.</p><p>{defaultModelText(null)}. The current model, source and readiness could not be checked here and remain unavailable. Task source order does not select their source.</p><p>Price unavailable. Answers have their own monthly sublimit inside the company monthly limit.</p></section>}
 </section>;
}

function DesignReviewRow() { return <section id="design-review-model" aria-label="Design review model"><h3>Design review</h3><p>{defaultModelText(null)}. Automatic. Chosen when the design is reviewed, when enabled for the project. Reviewer, source and price are unavailable here.</p></section>; }

/** The drafts of the step pickers and their one Save, shared by this card and the Models page's "Model for each step" rows: a pick is a draft until Save, each save moves against the revision Code answered. */
export function useStepChanges({ data, reload, scope }: { data: AgentModelsRead; reload: () => void; scope: ReturnType<typeof useModelScope> }) {
 const { api, active } = scope;
  const [busy, setBusy] = useState(false);
 const [notice, setNotice] = useState<{ ok: boolean; text: string }>();
 // What the person picked but has not saved, by step. A step is changed only when its pick differs from what is saved.
 const [drafts, setDrafts] = useState<Readonly<Record<string, string>>>({});
 const savedOf = (stage: string) => data.steps.find(step => step.stage === stage)?.setting ?? SAME;
 const valueOf = (stage: string) => drafts[stage] ?? savedOf(stage);
 const pick = (stage: string, value: string) => { setNotice(undefined); setDrafts(old => { const next = { ...old }; if (value === savedOf(stage)) delete next[stage]; else next[stage] = value; return next; }); };
 const changed = Object.keys(drafts).filter(stage => drafts[stage] !== savedOf(stage));
 async function save() {
  if (!active() || busy || !data.canChange || changed.length === 0) return;
  setBusy(true); setNotice(undefined);
  let revision = data.revision, done = 0;
  try {
   for (const stage of changed) {
    const value = drafts[stage]!;
    const body = value === SAME ? { action: "clear", stage, expectedRevision: revision } : { action: "set", stage, model: value, expectedRevision: revision };
    const answer = await api.sendAnswer("POST", AGENT_MODELS_PATH, body, { parse: (reply: unknown) => reply }, { retry: "never" });
    done += 1;
    // Each save moves the revision on: the next step is sent against the one Code answered, so a chain of changes never goes stale against itself.
    const next = typeof answer === "object" && answer !== null ? (answer as { revision?: unknown }).revision : undefined;
    if (typeof next === "number" && Number.isSafeInteger(next)) revision = next; else revision += 1;
   }
   if (!active()) return;
   setDrafts({});
   setNotice({ ok: true, text: done === 1 ? W.saved : `${W.saved} ${String(done)} steps changed.` });
  } catch (error) {
   if (!active()) return;
   // The steps saved before the refusal are no longer drafts; the rest stay for another try.
   setDrafts(old => { const next = { ...old }; for (const stage of changed.slice(0, done)) delete next[stage]; return next; });
   setNotice({ ok: false, text: (done > 0 ? `${String(done)} saved, then it stopped. ` : "") + (error instanceof ApiError ? error.message : "Couldn't save that. Try again.") });
  } finally { if (active()) { setBusy(false); reload(); } }
 }
 return { busy, notice, drafts, valueOf, pick, changed, save, savedOf };
}

function Steps({ data, reload, scope, compact }: { data: AgentModelsRead; reload: () => void; scope: ReturnType<typeof useModelScope>; compact: boolean }) {
 const names = useContext(ModelNames), { busy, notice, valueOf, pick, changed, save } = useStepChanges({ data, reload, scope });
 return <>
  {!data.canChange && <p data-testid="step-models-read-only">{W.readOnly}</p>}
  <ul className="rv-step-models-list">{STEP_GROUPS.map(group => {
   const step = data.steps.find(s => s.stage === group.stage);
   const automatic = group.stage === "build" && !compact ? <li><DesignReviewRow /></li> : null;
   if (step === undefined) return <Fragment key={group.stage}><li data-testid={`step-model-${group.stage}`}><p>{group.label}: Not available on this Rovara yet.</p><p>{defaultModelText(null)}</p></li>{automatic}</Fragment>;
   const companions = group.stage === "plan" ? ["understand", "plan"] : group.stage === "code_review" ? ["code_review", "security_review"] : [group.stage];
   const results = companions.map(stage => data.steps.find(s => s.stage === stage)).filter(s => s !== undefined);
   const runs = step.effective;
   const facts = runs === null ? undefined : data.facts?.[runs.model];
   const price = facts?.priceKnown === false ? W.priceUnknown : priceText(runs?.priceUsdPerMillion);
   const current = step.setting === null ? defaultModelText(step.refused ? null : runs?.model === undefined ? null : names(runs.model)) : `Your choice: ${names(step.setting)}`;
   const stale = step.setting !== null && !data.offered.includes(step.setting) ? [{ value: step.setting, label: `${names(step.setting)} (${notOfferedNote(data, step.setting)})`, disabled: true }] : [];
   return <Fragment key={group.stage}><li data-testid={`step-model-${group.stage}`}>
    {data.canChange
     ? <Select label={GROUP_PICKER_LABEL[group.stage] ?? group.label} value={valueOf(group.stage)} disabled={busy} onValueChange={value => { pick(group.stage, value); }}
        options={[{ value: SAME, label: defaultModelText(step.setting === null && !step.refused && runs?.model !== undefined ? names(runs.model) : null) }, ...data.offered.map(id => ({ value: id, label: names(id) })), ...stale]} />
     : <p><b>{GROUP_PICKER_LABEL[group.stage] ?? group.label}</b></p>}
    {alsoUsed(group.stage)}
    {!compact && <p><VisibleText text={current} /></p>}
    {data.canChange && valueOf(group.stage) !== SAME && <Button disabled={busy} onClick={() => { pick(group.stage, SAME); }}>{BACK_TO_DEFAULT}</Button>}
    {(!compact || step.refused || runs === null || facts !== undefined) && <p className="rv-muted">{step.refused || runs === null ? <span role="alert">{W.refused}</span>
     : <>Runs on <span title={runs.model}><VisibleText text={names(runs.model)} />{names(runs.model) !== runs.model && <small data-testid={`step-model-id-${group.stage}`}> {runs.model}</small>}</span>{runs.companyDefault ? " (company model)" : ""}. <span data-testid={`step-model-price-${group.stage}`}>{price ?? W.noPrice}</span>{facts?.tested === true && <> <b>{W.tested}</b></>}{facts?.free === true && <> {W.free}</>}</>}</p>}
    {results.filter(result => result.stage !== group.stage).map(result => <div key={result.stage} data-testid={`step-model-${result.stage}`}>
     {data.canChange
      ? <Select label={COMPANION_LABEL[result.stage] ?? result.stage} value={valueOf(result.stage)} disabled={busy} onValueChange={value => { pick(result.stage, value); }}
         options={[{ value: SAME, label: defaultModelText(result.setting === null && !result.refused && result.effective !== null ? names(result.effective.model) : null) }, ...data.offered.map(id => ({ value: id, label: names(id) })), ...(result.setting !== null && !data.offered.includes(result.setting) ? [{ value: result.setting, label: `${names(result.setting)} (${notOfferedNote(data, result.setting)})`, disabled: true }] : [])]} />
      : <p><b>{COMPANION_LABEL[result.stage] ?? result.stage}</b></p>}
     {alsoUsed(result.stage)}
     {(!compact || result.refused || result.effective === null || data.facts?.[result.effective.model] !== undefined) && <p style={{ margin: 0, color: "var(--rv-text-muted)", fontSize: "var(--rv-font-sm)" }}>{result.refused || result.effective === null ? <span role="alert">{W.refused}</span> : <>Runs on <VisibleText text={names(result.effective.model)} />. {data.facts?.[result.effective.model]?.priceKnown === false ? W.priceUnknown : priceText(result.effective.priceUsdPerMillion) ?? W.noPrice}</>}</p>}
    </div>)}
    {!compact && <p className="rv-muted">Serving source is checked when the task runs. Changes apply at the next model selection, not during a call.</p>}
   </li>{automatic}</Fragment>;
  })}</ul>
  {notice !== undefined && <p role={notice.ok ? "status" : "alert"} data-testid={notice.ok ? "step-models-saved" : "step-models-error"}><VisibleText text={notice.text} /></p>}
  {data.canChange && changed.length > 0 && notice === undefined && <p role="status" data-testid="step-models-unsaved">{W.unsaved}</p>}
  {data.canChange && <div style={compact ? SAVE_BAR_COMPACT : SAVE_BAR}><Button variant="primary" busy={busy} disabled={changed.length === 0} onClick={() => { void save(); }}>{W.save}</Button></div>}
 </>;
}
