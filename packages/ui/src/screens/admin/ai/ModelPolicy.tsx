// Admin > AI (model system slice 7, MODEL-SYSTEM-FINAL-DESIGN 6.6): how Rovara picks, every model offered, the company's rules, its pinned jobs, notices and "Test a model", with one Save.
// Nothing saves on a click: changes collect in a bar that shows before and after in Code's fixed words (the preview), then Save or Discard. Owners and admins change; a member reads.
// Every read tolerates an older Rovara Code: a missing route says "not available yet", a missing fact says "not rated yet", never an error.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AGENT_MODELS_PATH, readAgentModels, type AgentModelsRead } from "../../../api/agent-models.js";
import { MODEL_POLICY_PATH, MODEL_POLICY_PREVIEW_PATH, PIN_JOBS, PIN_JOB_LABELS, CHECKING_JOBS, readModelPolicy, readPolicyPreview, readPolicySaved, type ModelPolicyRead, type PinJob, type PolicyRules, type Tier } from "../../../api/model-policy.js";
import { ApiError } from "../../../api/errors.js";
import { Button } from "../../../design/Button.js";
import { Checkbox } from "../../../design/Checkbox.js";
import { DataTable } from "../../../design/DataTable.js";
import { Select } from "../../../design/Select.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { LearningModelCard } from "../ai-spending/LearningModelCard.js";
import { sourceLabel } from "../models/source-order.js";
import { modelScopeId, useModelScope } from "../../setup/model-scope.js";
import { HeldLine, Section, modelName } from "../../company-money-ai-read/Parts.js";
import { AI_WORDS, RATING_JOB_WORDS, SOURCE_NAMES, TIER_WORDS, dayWords, draftOf, ratedFor, ratingWords, retiringOn, retiringWords, sameRules, statusWords, type PinEdit } from "./ai-words.js";
import { TestModel } from "./TestModel.js";
import "./ai.css";

type Who = { orgId: string; developerId: string; role: "owner" | "admin" | "member" };
const notServed = (error: unknown) => error instanceof ApiError && error.status === 501;
/** A refused read (signed out, or no longer allowed) removes what it showed: stale facts never stay beside a refusal. */
const refusedRead = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403);
const allows = (list: "all" | string[], name: string) => list === "all" || list.includes(name);
/** Sets one name in or out of an allowed list; every name known allowed becomes "all" again. */
function toggled(list: "all" | string[], known: readonly string[], name: string, on: boolean): "all" | string[] {
 const current = list === "all" ? known.slice() : list.slice();
 const next = on ? [...new Set([...current, name])] : current.filter(item => item !== name);
 return known.every(item => next.includes(item)) ? "all" : next;
}

/** The page's model sections. Mount inside the Admin AI page; `role` decides who may change. */
export function ModelPolicySections(who: Who) {
 return <ScopedPolicy key={modelScopeId(who.orgId, who.developerId, who.role)} {...who} />;
}

function ScopedPolicy({ orgId, developerId, role }: Who) {
 const scope = useModelScope("ai-policy", orgId, developerId, role), { api, key } = scope;
 const policy = useQuery({ queryKey: [...key, "policy"], queryFn: () => api.get(MODEL_POLICY_PATH, { parse: readModelPolicy }), gcTime: 0, refetchOnWindowFocus: false, retry: false });
 const models = useQuery({ queryKey: [...key, "models"], queryFn: () => api.get(AGENT_MODELS_PATH, { parse: readAgentModels }), gcTime: 0, refetchOnWindowFocus: false, retry: false });
 return <>
  <Section id="ai-picks" title={AI_WORDS.picksTitle}>
   <p className="g2-note">{AI_WORDS.picksIntro}</p>
   <ul className="rv-ai-picks"><li>{AI_WORDS.picksSmall}</li><li>{AI_WORDS.picksStandard}</li><li>{AI_WORDS.picksRisky}</li></ul>
  </Section>
  <Models read={models} />
  {policy.isPending ? <Section id="ai-rules" title={AI_WORDS.rulesTitle}><Skeleton label="Loading the company's AI rules" /></Section>
   : policy.isError ? <Section id="ai-rules" title={AI_WORDS.rulesTitle}><HeldLine role="status">{notServed(policy.error) || (policy.error instanceof ApiError && policy.error.status === 404) ? AI_WORDS.notYet : "The company's AI rules couldn't be read just now. Try again."}</HeldLine>{!notServed(policy.error) && <Button onClick={() => { void policy.refetch(); }}>Try again</Button>}</Section>
   : <Editor who={{ orgId, developerId, role }} policy={policy.data} models={models.data} scope={scope} reload={async () => { await Promise.all([policy.refetch(), models.refetch()]); }} />}
  {/* The lessons learning model has its own record until the company's one AI record covers it (slice 10): always shown, whether or not the AI record is served. */}
  <Section id="ai-learning" title={AI_WORDS.quickTitle}><LearningModelCard orgId={orgId} developerId={developerId} role={role} compact /></Section>
  <TestModel who={{ orgId, developerId, role }} models={models.data} scope={scope} />
 </>;
}

function Models({ read }: { read: { isPending: boolean; isError: boolean; error: unknown; data: AgentModelsRead | undefined; refetch: () => unknown } }) {
 const data = read.isError && refusedRead(read.error) ? undefined : read.data;
 return <Section id="ai-models" title={AI_WORDS.modelsTitle}>
  <p className="g2-note">{AI_WORDS.modelsIntro}</p>
  {data === undefined ? read.isPending ? <Skeleton label="Loading the models" /> : <HeldLine role="status">{notServed(read.error) ? AI_WORDS.notYet : "The models couldn't be read just now. Try again."}</HeldLine>
   : data.offered.length === 0 ? <HeldLine role="status">{AI_WORDS.modelsNone}</HeldLine>
   : <>
    {data.catalog === undefined && <HeldLine role="status">{AI_WORDS.modelsNoFacts}</HeldLine>}
    <DataTable caption="Models offered to the company" rows={data.offered} rowKey={id => id} columns={[
     { key: "model", title: "Model", render: id => <span title={id}>{modelName(id)}{modelName(id) !== id && <small className="g2-model-id"> {id}</small>}</span> },
     { key: "maker", title: "Maker", render: id => data.catalog?.[id]?.maker ?? "Not known" },
     { key: "standing", title: "Rated for", render: id => {
      const ratings = data.catalog?.[id]?.ratings;
      const lines = ratings === undefined ? [] : (Object.keys(RATING_JOB_WORDS) as (keyof typeof RATING_JOB_WORDS)[]).flatMap(job => ratings[job] === undefined ? [] : [ratingWords(job, ratings[job]!)]);
      return lines.length === 0 ? "Not rated yet" : <ul className="rv-ai-ratings">{lines.map(line => <li key={line}>{line}</li>)}</ul>;
     } },
     { key: "status", title: "Status", render: id => <>{statusWords(data.catalog?.[id]) ?? "Not known"}{retiringWords(data.catalog?.[id]) !== undefined && <strong className="rv-ai-retiring"> {retiringWords(data.catalog?.[id])}{data.catalog?.[id]?.retiring?.replacement === undefined ? "" : `, use ${modelName(data.catalog[id]!.retiring!.replacement!)} instead`}. Never a default.</strong>}</> },
     { key: "price", title: "Price", render: id => { const p = data.catalog?.[id]?.price; return data.facts?.[id]?.priceKnown === false ? "No price listed" : p === undefined ? "Not listed" : `$${p.input} in / $${p.output} out per million tokens`; } },
    ]} />
   </>}
 </Section>;
}

type Scope = ReturnType<typeof useModelScope>;
function Editor({ who, policy, models, scope, reload }: { who: Who; policy: ModelPolicyRead; models: AgentModelsRead | undefined; scope: Scope; reload: () => Promise<void> }) {
 const { api, key, active } = scope, client = useQueryClient();
 const canChange = policy.canChange && who.role !== "member";
 const [rules, setRules] = useState<PolicyRules>(policy.rules);
 const [edits, setEdits] = useState<Partial<Record<PinJob, PinEdit>>>({});
 const [busy, setBusy] = useState(false);
 const [notice, setNotice] = useState<{ ok: boolean; text: string }>();
 const draft = useMemo(() => draftOf(policy.revision, policy, rules, edits), [policy, rules, edits]);
 const draftKey = JSON.stringify(draft ?? null);
 const preview = useQuery({
  queryKey: [...key, "preview", draftKey], enabled: canChange && draft !== undefined, gcTime: 0, refetchOnWindowFocus: false, retry: false,
  queryFn: () => api.sendAnswer("POST", MODEL_POLICY_PREVIEW_PATH, draft, { parse: readPolicyPreview }, { retry: "never" }),
 });
 const catalog = models?.catalog;
 const makers = useMemo(() => [...new Set([...(catalog === undefined ? [] : Object.values(catalog).flatMap(f => f.maker === undefined ? [] : [f.maker])), ...(policy.rules.makersAllowed === "all" ? [] : policy.rules.makersAllowed)])].sort(), [catalog, policy.rules.makersAllowed]);
 const sourceNames = useMemo(() => [...SOURCE_NAMES, ...(policy.rules.sources === "all" ? [] : policy.rules.sources.filter(s => !SOURCE_NAMES.includes(s)))], [policy.rules.sources]);
 const offered = useMemo(() => (models?.offered ?? []).filter(id => catalog?.[id]?.maker === undefined || allows(rules.makersAllowed, catalog[id]!.maker!)), [models, catalog, rules.makersAllowed]);

 function discard() { setRules(policy.rules); setEdits({}); setNotice(undefined); }
 async function save() {
  if (draft === undefined || !active()) return;
  setBusy(true); setNotice(undefined);
  try {
   await api.sendAnswer("PUT", MODEL_POLICY_PATH, draft, { parse: readPolicySaved }, { retry: "never" });
   if (!active()) return;
   await client.invalidateQueries({ queryKey: ["company-money-ai-read", who.orgId, who.developerId] });
   await reload();
   if (!active()) return;
   setEdits({}); setNotice({ ok: true, text: AI_WORDS.saved });
  } catch (error) {
   if (!active()) return;
   const stale = error instanceof ApiError && (error.status === 409 || error.code === "CHANGE_STALE");
   if (stale) { await reload(); if (!active()) return; setEdits({}); }
   setNotice({ ok: false, text: stale ? AI_WORDS.stale : error instanceof ApiError ? error.message : AI_WORDS.saveFailed });
  } finally { if (active()) setBusy(false); }
 }
 const retiring = (models?.offered ?? []).flatMap(id => retiringOn(catalog?.[id]) === undefined ? [] : [id]);
 const pinnedRetiring = PIN_JOBS.flatMap(job => { const m = policy.pins[job]?.model; return m != null && retiring.includes(m) ? [{ job, model: m }] : []; });

 return <>
  {policy.migratesOnSave && <HeldLine role="status">{AI_WORDS.migrates}</HeldLine>}
  {!canChange && <HeldLine role="status">{AI_WORDS.readOnly}</HeldLine>}
  <Section id="ai-rules" title={AI_WORDS.rulesTitle}>
   <fieldset className="rv-ai-rule" disabled={!canChange || busy}><legend>{AI_WORDS.sourcesLabel}</legend>
    {sourceNames.map(name => <Checkbox key={name} label={sourceLabel(name) === "Unknown source" ? name : sourceLabel(name)} checked={allows(rules.sources, name)} disabled={!canChange || busy} onCheckedChange={on => setRules({ ...rules, sources: toggled(rules.sources, sourceNames, name, on === true) })} />)}
   </fieldset>
   <fieldset className="rv-ai-rule" disabled={!canChange || busy}><legend>{AI_WORDS.rovaraAiLabel}</legend>
    <label><input type="radio" name="ai-rovara-ai" disabled={!canChange || busy} checked={rules.rovaraAi === "fallback"} onChange={() => setRules({ ...rules, rovaraAi: "fallback" })} /> {AI_WORDS.rovaraAiFallback}</label>
    <label><input type="radio" name="ai-rovara-ai" disabled={!canChange || busy} checked={rules.rovaraAi === "never"} onChange={() => setRules({ ...rules, rovaraAi: "never" })} /> {AI_WORDS.rovaraAiNever}</label>
   </fieldset>
   <fieldset className="rv-ai-rule" disabled={!canChange || busy}><legend>{AI_WORDS.makersLabel}</legend>
    {makers.length === 0 ? <p className="g2-note">{AI_WORDS.makersNone}</p> : makers.map(name => <Checkbox key={name} label={name} checked={allows(rules.makersAllowed, name)} disabled={!canChange || busy} onCheckedChange={on => setRules({ ...rules, makersAllowed: toggled(rules.makersAllowed, makers, name, on === true) })} />)}
   </fieldset>
   <Select label={AI_WORDS.tierLabel} value={rules.minimumTier} disabled={!canChange || busy} onValueChange={value => setRules({ ...rules, minimumTier: value as Tier })} options={(["small", "standard", "risky"] as const).map(tier => ({ value: tier, label: TIER_WORDS[tier] }))} />
  </Section>
  <Section id="ai-pins" title={AI_WORDS.pinsTitle}>
   <p className="g2-note">{AI_WORDS.pinsIntro}</p>
   <ul className="rv-ai-pins">
    {PIN_JOBS.map(job => <PinRow key={job} job={job} policy={policy} models={models} offered={offered} edit={edits[job]} canChange={canChange && !busy} owner={who.role === "owner"} onEdit={edit => setEdits(prev => { const next = { ...prev }; if (edit === undefined) delete next[job]; else next[job] = edit; return next; })} />)}
   </ul>
  </Section>
  <Section id="ai-notices" title={AI_WORDS.noticesTitle}>
   {retiring.length === 0 && pinnedRetiring.length === 0 ? <p className="g2-note">{AI_WORDS.noNotices}</p> : <ul className="rv-ai-notices">
    {pinnedRetiring.map(({ job, model }) => <li key={`pin-${job}`} role="alert">{`${modelName(model)} stops working on ${dayWords(retiringOn(catalog?.[model])!)}. ${PIN_JOB_LABELS[job]} is pinned to it.`}</li>)}
    {retiring.filter(id => !pinnedRetiring.some(p => p.model === id)).map(id => <li key={id}>{`${modelName(id)} stops working on ${dayWords(retiringOn(catalog?.[id])!)}. No job is pinned to it.`}</li>)}
   </ul>}
  </Section>
  {notice !== undefined && <p role={notice.ok ? "status" : "alert"} className="rv-ai-notice" data-testid={notice.ok ? "ai-policy-saved" : "ai-policy-error"}><VisibleText text={notice.text} /></p>}
  {canChange && draft !== undefined && <div className="rv-ai-savebar" role="region" aria-label="Unsaved changes" data-testid="ai-save-bar">
   <p><strong>{`${AI_WORDS.saveBarTitle} ${preview.data === undefined ? "" : String(preview.data.changes.length) + " thing" + (preview.data.changes.length === 1 ? "" : "s")}`.trim()}</strong></p>
   {preview.isPending ? <p role="status">{AI_WORDS.previewing}…</p>
    : preview.isError ? <p role="alert">{preview.error instanceof ApiError && preview.error.status !== 501 ? preview.error.message : AI_WORDS.previewFailed}</p>
    : <ul className="rv-ai-changes">{preview.data.changes.map(change => <li key={change.what}><strong>{change.what}:</strong> {change.before} to {change.after}{change.effects.length > 0 && <ul>{change.effects.map(effect => <li key={effect}>{effect}</li>)}</ul>}</li>)}</ul>}
   {preview.data?.lessSafe === true && <p role="status">{AI_WORDS.lessSafe}</p>}
   <div className="rv-ai-actions"><Button onClick={discard} disabled={busy}>{AI_WORDS.discard}</Button><Button variant="primary" busy={busy} disabled={preview.data === undefined} onClick={() => { void save(); }}>{AI_WORDS.save}</Button></div>
  </div>}
 </>;
}

function PinRow({ job, policy, models, offered, edit, canChange, owner, onEdit }: { job: PinJob; policy: ModelPolicyRead; models: AgentModelsRead | undefined; offered: string[]; edit: PinEdit | undefined; canChange: boolean; owner: boolean; onEdit: (edit: PinEdit | undefined) => void }) {
 const pin = policy.pins[job], current = edit === undefined ? (pin?.model ?? null) : edit === null ? null : edit.model;
 const catalog = models?.catalog, checking = (CHECKING_JOBS as readonly string[]).includes(job);
 const labelOf = (id: string) => `${modelName(id)}${retiringOn(catalog?.[id]) === undefined ? "" : ` (retiring on ${dayWords(retiringOn(catalog?.[id])!)})`}${checking && catalog !== undefined ? (ratedFor(catalog[id], job) ? " (rated)" : " (not rated)") : ""}`;
 const options = [{ value: "", label: AI_WORDS.rovaraPicks }, ...offered.map(id => ({ value: id, label: labelOf(id) })), ...(current !== null && !offered.includes(current) ? [{ value: current, label: labelOf(current) }] : [])];
 const unrated = checking && current !== null && catalog !== undefined && !ratedFor(catalog[current], job);
 const accepted = edit !== undefined && edit !== null ? edit.accept === true : pin?.accept !== undefined;
 const who = pin === undefined ? undefined : pin.keptFromBefore === true ? "kept from your earlier settings" : `pinned by ${pin.by} on ${dayWords(pin.at)}`;
 return <li className="rv-ai-pin" data-job={job}>
  <strong>{PIN_JOB_LABELS[job]}</strong>
  <Select label={`${PIN_JOB_LABELS[job]} model`} value={current ?? ""} disabled={!canChange} options={options} onValueChange={value => onEdit(value === "" ? (pin === undefined ? undefined : null) : value === pin?.model ? undefined : { model: value })} />
  {pin !== undefined && edit === undefined && who !== undefined && <small>{who}{pin.accept !== undefined ? `, below Rovara's bar, accepted by ${pin.accept.by} on ${dayWords(pin.accept.at)}` : ""}</small>}
  {current !== null && <Button disabled={!canChange} onClick={() => onEdit(pin === undefined ? undefined : null)}>{AI_WORDS.letRovaraPick}</Button>}
  {unrated && <div className="rv-ai-unrated"><p role="status">{AI_WORDS.notRatedNotes}</p>
   <Checkbox label={AI_WORDS.acceptLabel} checked={accepted} disabled={!canChange || !owner || pin?.accept !== undefined && edit === undefined} onCheckedChange={on => onEdit({ model: current!, ...(on === true ? { accept: true as const } : {}) })} />
   <small>{owner ? AI_WORDS.acceptWords : AI_WORDS.acceptOwnersOnly}</small></div>}
 </li>;
}
