// Guided onboarding PR 15 (DEC 254l item 7, DEC 254n item 1): the company step "AI and spending", chosen before the first setup run. Two things and
// one Save: who pays for the AI (Rovara's AI, or the company's own provider, connected on its existing page) and one company monthly limit (the saved one, else the existing default prefilled).
// The models are not chosen here (model system slice 7): Rovara picks them for each task, and the company's rules and pinned jobs live on Admin > AI (screens/admin/ai).
//
// Save writes, in this order: the monthly limit (Cloud's company settings route, only when it changed), then the AI source (Cloud's agent AI route,
// only when it changed). The server checks each write.
// A plain member sees the step read only. Every refusal shown is the server's own fixed sentence.
//
// PR 9 (the setup shell) places this step; Company settings shows the same component (screens/admin/ai-spending).
import { useEffect, useRef, useState } from "react";
import { limitWords, microsOfUsd } from "@agentx/contracts/web";
import { Link, useLocation } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { COMPANY_MONTHLY_DEFAULT_USD, dollarsOf } from "../../api/ai-spend.js";
import { AGENT_MODELS_PATH, readAgentModels, type AgentModelsRead } from "../../api/agent-models.js";
import { AGENT_AI_PATH, readAgentAi, type AgentAiRead, type AgentAiSource } from "../../api/admin-agent-ai.js";
import { ORG_SETTINGS_PATH, readCompanySettings, type CompanySettingsRead } from "../../api/admin-company.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { Skeleton } from "../../design/Skeleton.js";
import { TextField } from "../../design/TextField.js";
import { VisibleText } from "../../design/VisibleText.js";
import { sourceLabel } from "../admin/models/source-order.js";
import { ProjectScopeContext } from "../admin/admin-context.js";
import { modelScopeId, useModelScope } from "./model-scope.js";
import { CompanyAiConnections } from "../admin/ai-spending/CompanyAiConnections.js";
import "./ai-spend.css";

export type CompanyRole = "owner" | "admin" | "member";
const MICROS = 1_000_000;
/** The company budgets allow up to $1,000,000 a month. */
const MONTHLY_MAX_USD = 1_000_000;
export const AI_SPEND_STEP_WORDS = Object.freeze({
 title: "AI and spending",
 intro: "Choose who pays for the AI and the most the company spends on AI in a month. Setup runs use AI, so this comes first.",
 rovara: "Rovara's AI",
 defaultNote: "Rovara's AI, billed to your company",
 rovaraText: "Nothing to connect. Charged per use on the company's bill, inside the monthly limit.",
 own: "Your own provider",
 ownText: "Your company's own AI account pays the provider directly. Rovara still counts it under the monthly limit.",
 anthropic: "Your own Anthropic key",
 bedrock: "Your own Bedrock",
 connectAnthropic: "Connect your Anthropic key",
 openai: "Your own OpenAI key",
 connectOpenAi: "Connect your OpenAI key",
 manageSource: "Manage this AI connection",
  modelsLine: "Rovara picks the models for each task from what the task touches. Set limits, rules and pinned jobs on Admin > AI.",
 limit: "Company monthly limit (USD)",
 limitHint: "Prefilled. AI work stops for the month when the company reaches it.",
 badLimit: "The monthly limit must be an amount in dollars above 0, like 500 or 1500.50, up to 1,000,000.",
 readOnly: "Only a company owner or admin can change this. Ask one of them.",
 saved: "Saved.",
 pending: "The server reports that the monthly limit is waiting for another admin to approve it.",
});
const W = AI_SPEND_STEP_WORDS;
const usdText = (usd: number) => (Number.isInteger(usd) ? String(usd) : usd.toFixed(2));

/**
 * `spending` is G2's "Change spending" dialog (WIRING-1 restore): the source choice (who pays) and the monthly limit with the setup step's one Save, the same handlers and refusals; no connection forms (those are another dialog).
 * Setup shows the whole step (no prop).
 */
export function AiSpendStep({ role, developerId, orgId = "", company = "", onSaved, onContinue, spending = false }: { role: CompanyRole; developerId: string; orgId?: string; company?: string; onSaved?: () => void; onContinue?: () => void; spending?: boolean }) {
 return <AiSpendScope key={modelScopeId(orgId, developerId, role)} {...{ role, developerId, orgId, company, onSaved, onContinue, spending }} />;
}
function AiSpendScope({ role, developerId, orgId, company, onSaved, onContinue, spending }: { role: CompanyRole; developerId: string; orgId: string; company: string; onSaved?: (() => void) | undefined; onContinue?: (() => void) | undefined; spending: boolean }) {
 const { api, key: scope, active } = useModelScope("ai-spend", orgId, developerId, role);
 const root = useRef<HTMLElement>(null), location = useLocation();
 const admin = role === "owner" || role === "admin";
 const source = useQuery({ queryKey: [...scope, "agent-ai"], queryFn: () => api.get(AGENT_AI_PATH, { parse: readAgentAi }), enabled: admin, gcTime: 0, refetchOnWindowFocus: false });
 const settings = useQuery({ queryKey: [...scope, "settings"], queryFn: () => api.get(ORG_SETTINGS_PATH, { parse: readCompanySettings }), enabled: admin, gcTime: 0, refetchOnWindowFocus: false });
 const tasks = useQuery({ queryKey: ["step-models", orgId, developerId, role], queryFn: () => api.get(AGENT_MODELS_PATH, { parse: readAgentModels }), enabled: admin, gcTime: 0, refetchOnWindowFocus: false });
 const [notice, setNotice] = useState<Notice>();
 const reload = async () => {
  const [nextSource, nextSettings, nextTasks] = await Promise.all([source.refetch(), settings.refetch(), tasks.refetch()]);
  if (!active() || !nextSource.isSuccess || !nextSettings.isSuccess) return undefined;
  return { source: nextSource.data, settings: nextSettings.data, ready: persistedReady(nextSource.data, nextSettings.data, nextTasks.isSuccess ? nextTasks.data : undefined) };
 };
 const complete = admin && source.isSuccess && settings.isSuccess && source.failureCount === 0 && settings.failureCount === 0;
 const visibleNotice = notice?.ok ? complete && notice.reads?.source === source.data && notice.reads.settings === settings.data : notice !== undefined;
 const ready = complete && !source.isFetching && !settings.isFetching && !tasks.isFetching && tasks.isSuccess && persistedReady(source.data, settings.data, tasks.data);
 useEffect(() => {
  if (!location.hash || (admin && (source.isPending || settings.isPending))) return;
  const focus = () => {
   const target = root.current?.querySelector<HTMLElement>(`[id="${location.hash.slice(1).replace(/[^a-z-]/gu, "")}"]`);
   if (!target) return false;
   target.tabIndex = -1; target.focus(); target.scrollIntoView?.({ block: "start" }); return true;
  };
  // Wait for the actual replacement row rather than an initial loading placeholder.
  const timer = setTimeout(() => { if (focus()) observer.disconnect(); }, 0);
  const observer = new MutationObserver(() => { if (focus()) observer.disconnect(); });
  if (root.current) observer.observe(root.current, { childList: true, subtree: true });
  return () => { clearTimeout(timer); observer.disconnect(); };
 }, [location.hash, admin, source.isPending, settings.isPending, complete]);
 return <ProjectScopeContext.Provider value={{ orgId, company, developerId, role, checking: false }}><section ref={root} className={spending ? "rv-ai-spend rv-ai-spend-step rv-ai-spend-compact" : "rv-ai-spend rv-ai-spend-step"} aria-label={W.title} data-testid="ai-spend-step">
  {!spending && <p>{W.intro}</p>}
  {visibleNotice && notice !== undefined && <p role={notice.ok ? "status" : "alert"} data-testid={notice.ok ? "ai-spend-saved" : "ai-spend-error"}><VisibleText text={notice.text} /></p>}
  {notice?.check && <Button disabled={source.isFetching || settings.isFetching} onClick={() => {
   void reload().then(next => { if (active() && next) setNotice({ ok: true, text: observedSettings(next), reads: next }); });
  }}>Check</Button>}
  {complete
   ? <Form orgId={orgId} developerId={developerId} role={role} source={source.data} settings={settings.data} setNotice={setNotice} onSaved={async confirmed => {
    const persisted = await reload();
    if (active() && !persisted) setNotice({ ok: false, check: true, text: "Rovara didn't confirm this yet. Couldn't re-read AI and spending. Check the current settings before saving again." });
    if (active() && confirmed && persisted !== undefined && (persisted.ready || spending)) onSaved?.();
    return persisted;
   }} ready={ready} onContinue={onContinue} spending={spending} />
   : <>
    {spending && (source.isPending || settings.isPending) && <Skeleton label="Loading AI and spending" />}
    {!admin && !spending && <section id="ai-connections"><h2>AI connections</h2><p>{W.readOnly}</p></section>}
    {admin && spending && source.isError && <ReadFailure read={source} row="source" serverWords={spending} retry={!notice?.check} />}
    {admin && !spending && <CompanyAiConnections><section aria-label="Task AI source">{source.isPending ? <Skeleton label="Loading task AI source" /> : source.isError ? <ReadFailure read={source} row="source" retry={!notice?.check} /> : <p>Task source: {sourceLabel((source.data.source ?? source.data.effectiveSource) ?? "unknown")}.</p>}</section></CompanyAiConnections>}
    {!spending && <p>{W.modelsLine}</p>}
    {admin && spending && settings.isError && <ReadFailure read={settings} row="settings" serverWords={spending} retry={!notice?.check} />}
    {admin && !spending && <section aria-label="Company spending">{settings.isPending ? <Skeleton label="Loading company spending" /> : settings.isError ? <ReadFailure read={settings} row="settings" retry={!notice?.check} /> : <p>{W.limit}: {settings.data.monthlyCapUsd ?? "Not saved"}</p>}</section>}
   </>}
  {onContinue && !complete && <Button data-testid="onboard-continue-repos" disabled>Continue to pick repos</Button>}
 </section></ProjectScopeContext.Provider>;
}

// Only persisted required inputs count. Optional learning/second review reads never gate setup.
function persistedReady(source: AgentAiRead, settings: CompanySettingsRead, tasks: AgentModelsRead | undefined) {
 const serving = source.source ?? source.effectiveSource;
 const required = ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"];
 const taskReady = tasks !== undefined && required.every(stage => tasks.steps.some(step => step.stage === stage && !step.refused && step.effective !== null));
 return taskReady && settings.modelGateway?.ready === true && serving !== null && source.available[serving] && typeof settings.monthlyCapUsd === "number" && settings.monthlyCapUsd > 0;
}
function ReadFailure({ read, row, retry = true, serverWords = false }: { retry?: boolean; serverWords?: boolean; read: { error: unknown; refetch: () => unknown }; row: "model" | "source" | "settings" }) {
 const notYet = read.error instanceof ApiError && read.error.status === 501;
 const label = row === "model" ? "AI and spending" : row === "source" ? "Task AI source" : "Company spending";
 return <><p role="alert" data-testid={row === "model" ? "ai-spend-read-error" : `ai-spend-${row}-read-error`}>{serverWords && read.error instanceof ApiError ? <VisibleText text={read.error.message} /> : notYet ? `${label} isn't available on this Rovara yet.` : `Couldn't load ${label === "AI and spending" ? "AI and spending" : label.toLowerCase()}. Try again.`}</p>{!notYet && retry && <Button onClick={() => { void read.refetch(); }}>Try again</Button>}</>;
}

type Loaded = { source: AgentAiRead; settings: CompanySettingsRead };
function observedSettings(read: Loaded): string {
 const serving = read.source.source ?? read.source.effectiveSource;
 const cap = read.settings.monthlyCapUsd;
 return `Current AI source: ${serving === null ? "could not be checked" : sourceLabel(serving)}. Company monthly limit: ${typeof cap === "number" && !Number.isNaN(microsOfUsd(cap)) ? limitWords(microsOfUsd(cap)) : "not saved"}.`;
}
type Choice = "rovara" | "own";
type Notice = { ok: boolean; text: string; reads?: Loaded; check?: boolean } | undefined;
function Form({ source, settings, setNotice, onSaved, developerId, role, orgId, ready, onContinue, spending }: { spending: boolean; ready: boolean; onContinue: (() => void) | undefined; orgId: string; developerId: string; role: CompanyRole; source: AgentAiRead; settings: CompanySettingsRead; setNotice: (notice: Notice) => void; onSaved: (confirmed: boolean) => Promise<(Loaded & { ready: boolean }) | undefined> }) {
 const { api, active } = useModelScope("ai-spend", orgId, developerId, role, "company-draft"), query = useQueryClient();
 // DEC 254zzz263: what the company's agents use now (a saved choice, else the default it is on), never a guess.
 const shown = source.source ?? source.effectiveSource;
 const [loaded, setLoaded] = useState({ source, settings });
 const savedSource = source.source;
 const servedChoice = source.source ?? source.effectiveSource ?? "rovara";
 const [choice, setChoice] = useState<Choice>(shown === null || shown === "rovara" ? "rovara" : "own");
 const [own, setOwn] = useState<AgentAiSource>(shown !== null && shown !== "rovara" ? shown : "anthropic_key");
 const [sourceInteracted, setSourceInteracted] = useState(false);
 const savedCap = typeof loaded.settings.monthlyCapUsd === "number" ? loaded.settings.monthlyCapUsd : undefined;
 const [cap, setCap] = useState(usdText(savedCap ?? COMPANY_MONTHLY_DEFAULT_USD));
 const [busy, setBusy] = useState(false);
 // Keep the loaded limit baseline for this scope. Only an explicit save starts a new draft.
 const chosenSource: AgentAiSource = choice === "rovara" ? "rovara" : own;
 // Compatibility with an older server: without a served effective source the shown option is only a suggestion.
 const unsavedSuggestion = savedSource === null && (source.effectiveSource ?? null) === null && source.available[chosenSource] === true;
 // Connections can refresh the served source without resetting model, limit or explicit source drafts.
 // Compare an explicit source choice with that current read, rather than the first render's payer.
 const sourceChanged = unsavedSuggestion || (sourceInteracted && savedSource !== chosenSource && !(savedSource === null && servedChoice === chosenSource));
 const capUsd = dollarsOf(cap, MONTHLY_MAX_USD);
 const displayChoice = sourceInteracted ? choice : shown === null || shown === "rovara" ? "rovara" : "own";
 const displayOwn = sourceInteracted ? own : shown !== null && shown !== "rovara" ? shown : "anthropic_key";
 const sourceUsable = !sourceChanged || source.available[chosenSource];

 async function save() {
  if (!active()) return;
  if (capUsd === undefined || capUsd === 0) { setNotice({ ok: false, text: W.badLimit }); return; }
  setBusy(true); setNotice(undefined);
  let pending = false, wrote = false;
  try {
   const capMicros = Math.round((capUsd ?? 0) * MICROS);
   if ((savedCap === undefined || Math.round(savedCap * MICROS) !== capMicros)) {
    const saved = typeof loaded.settings.raw["budgets"] === "object" && loaded.settings.raw["budgets"] !== null ? loaded.settings.raw["budgets"] as Record<string, unknown> : {};
    // The learning cap is never above the company cap (Cloud refuses it): a lower company cap lowers it too.
    const learning = saved["learningMonthlyUsdMicros"];
    const budgets = { ...saved, companyMonthlyUsdMicros: capMicros, ...(typeof learning === "number" ? { learningMonthlyUsdMicros: Math.min(learning, capMicros) } : {}) };
    const answer = await api.sendAnswer("PUT", ORG_SETTINGS_PATH, { expectedVersion: loaded.settings.version, settings: { ...loaded.settings.raw, budgets } }, { parse: body => body }, { retry: "never" });
    wrote = true;
    pending = typeof answer === "object" && answer !== null && "pending" in answer && !("settings" in answer);
   }
   if (sourceChanged && savedSource !== chosenSource) await api.sendAnswer("PUT", AGENT_AI_PATH, { expectedVersion: source.version, source: chosenSource }, { parse: body => body }, { retry: "never" }).then(() => { wrote = true; });
   if (!active()) return;
   await query.invalidateQueries({ queryKey: ["admin", "lane-c"] });
   await query.invalidateQueries({ queryKey: ["step-models", orgId, developerId, role] });
   if (!active()) return;
   const next = await onSaved(!pending);
   // The AI and spending page reads who pays, the limit and the step models under its own keys: re-read them so the saved change shows without a reload.
   void query.invalidateQueries({ queryKey: ["company-money-ai-read", orgId, developerId] });
   if (active() && next) {
    setNotice({ ok: true, text: `${pending ? `${W.pending} ` : ""}${observedSettings(next)}`, reads: next });
    setLoaded(next);
    const nextSource = next.source.source ?? next.source.effectiveSource;
    {
     setChoice(nextSource === null || nextSource === "rovara" ? "rovara" : "own");
     setOwn(nextSource !== null && nextSource !== "rovara" ? nextSource : "anthropic_key"); setSourceInteracted(false);
     if (!pending) setCap(usdText(next.settings.monthlyCapUsd ?? COMPANY_MONTHLY_DEFAULT_USD));
    }
   }
  } catch (error) {
   if (!active()) return;
   setNotice({ ok: false, text: error instanceof ApiError ? error.message : "Couldn't save that. Try again." });
   // Part of it was saved: read everything again, so a retry names the new versions.
   if (wrote) { const next = await onSaved(false); if (active() && next) setLoaded(next); }
  } finally { if (active()) setBusy(false); }
 }

 const ownChoices = <>
   {displayChoice === "own" && <div className="rv-ai-spend-own" data-testid="ai-spend-own-choices">
    {displayOwn !== "anthropic_key" && displayOwn !== "bedrock_byo" && !(displayOwn === "openai_key" && source.listed.includes("openai_key")) ? <p data-testid="ai-spend-source-read-only">Saved source: <b>{sourceLabel(displayOwn)}</b>. {spending ? "Change it with Connect company AI or Change order on this page." : <Link className="rv-admin-b1-link" to="#ai-connections">{W.manageSource}</Link>}</p> : <>
     <p><label><input type="radio" name="ai-spend-own" value="anthropic_key" checked={displayOwn === "anthropic_key"} disabled={!source.available.anthropic_key} onChange={() => { setSourceInteracted(true); setChoice("own"); setOwn("anthropic_key"); }} /> {W.anthropic}{source.anthropicKeyConnected === false && <> <span data-testid="ai-spend-no-key">(not connected yet)</span></>}</label></p>
     {source.listed.includes("openai_key") && <p><label data-testid="ai-spend-openai"><input type="radio" name="ai-spend-own" value="openai_key" checked={displayOwn === "openai_key"} disabled={!source.available.openai_key} onChange={() => { setSourceInteracted(true); setChoice("own"); setOwn("openai_key"); }} /> {W.openai}{source.openaiKeyConnected === false && <> <span data-testid="ai-spend-no-openai-key">(not connected yet)</span></>}</label></p>}
     <p><label><input type="radio" name="ai-spend-own" value="bedrock_byo" checked={displayOwn === "bedrock_byo"} disabled={!source.available.bedrock_byo} onChange={() => { setSourceInteracted(true); setChoice("own"); setOwn("bedrock_byo"); }} /> {W.bedrock}{!source.available.bedrock_byo && " (coming soon)"}</label></p>
     {displayOwn === "openai_key" && source.openaiKeyConnected !== true && <p>{spending ? <span data-testid="ai-spend-connect-openai">{W.connectOpenAi} with Connect company AI on this page</span> : <Link className="rv-admin-b1-link" to="#ai-connections" data-testid="ai-spend-connect-openai">{W.connectOpenAi}</Link>}, then come back here.</p>}
     {displayOwn === "anthropic_key" && source.anthropicKeyConnected !== true && <p>{spending ? <span data-testid="ai-spend-connect">{W.connectAnthropic} with Connect company AI on this page</span> : <Link className="rv-admin-b1-link" to="#ai-connections" data-testid="ai-spend-connect">{W.connectAnthropic}</Link>}, then come back here.</p>}
    </>}
   </div>}
 </>;
 // The who-pays choice: one block, drawn inside the company connections in setup and on its own in G2's "Change spending" dialog.
 const payer = <>
  {source.sourceIsDefault && source.effectiveSource === "rovara" && <p data-testid="ai-spend-default">{W.defaultNote}.{!spending && <> <Link to="/app/admin/ai-spending#ai-connections">Change</Link></>}</p>}
  <fieldset disabled={busy} aria-label="Who pays for the AI"><legend>Who pays for the AI</legend>
   <p><label data-testid="ai-spend-rovara"><input type="radio" name="ai-spend-source" value="rovara" checked={displayChoice === "rovara"} disabled={!source.available.rovara} onChange={() => { setSourceInteracted(true); setChoice("rovara"); }} /> <b>{W.rovara}</b>: {W.rovaraText}</label></p>
   <p><label data-testid="ai-spend-own"><input type="radio" name="ai-spend-source" value="own" checked={displayChoice === "own"} onChange={() => { setSourceInteracted(true); setChoice("own"); }} /> <b>{W.own}</b>: {W.ownText}</label></p>
   {ownChoices}
  </fieldset>
 </>;
 const limit = <section className="rv-ai-spend-limit" aria-label="Monthly limit"><h2>Monthly limit</h2>
  <TextField label={W.limit} hint={W.limitHint} inputMode="decimal" value={cap} onChange={event => setCap(event.target.value)} disabled={busy} {...(capUsd === undefined || capUsd === 0 ? { error: W.badLimit } : {})} />
  </section>;
 const actions = <div className="rv-ai-spend-actions">
  <Button variant="primary" busy={busy} disabled={capUsd === undefined || capUsd === 0 || !sourceUsable} onClick={() => { void save(); }}>Save</Button>
  {onContinue && <Button data-testid="onboard-continue-repos" disabled={busy || !ready || sourceChanged || capUsd !== savedCap} onClick={onContinue}>Continue to pick repos</Button>}
  </div>;
 return <>
  {!spending && <CompanyAiConnections>{payer}</CompanyAiConnections>}
  {spending && <div data-spend="body">{payer}{limit}</div>}
  {!spending && <p>Task source: {(source.source ?? source.effectiveSource) === null ? "The current source could not be checked." : sourceLabel((source.source ?? source.effectiveSource)!)}. Model access is checked when used. {W.modelsLine}</p>}
  {!spending && limit}
  {spending ? <div data-spend="footer">{actions}</div> : actions}
 </>;
}
