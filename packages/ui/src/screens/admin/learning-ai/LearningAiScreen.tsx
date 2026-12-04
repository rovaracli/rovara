import { viewerTime } from "../../../design/viewer-time.js";
// Learning AI key (PRODUCT-LEARNING-CONNECT-ROUTE, DEC 226): the company's own AI provider account that lessons' learning calls run on, the
// company's monthly learning cap, and why lessons are or may be paused. Company admins only. The key is write-only: typed once, sent, never shown
// back. Company admins only, which the server checks too. It is never a project's key and is never used for a project's tests.
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LEARNING_AI_PATH, LEARNING_PROVIDER_LABELS, keyWhitespaceHint, readLearningAi, wrongProviderKeyHint, type LearningAiRead, type LearningProvider } from "../../../api/admin-learning-ai.js";
import { isNotConnected } from "../../../api/admin-company.js";
import { AGENT_AI_PATH, readAgentAi, type AgentAiSource } from "../../../api/admin-agent-ai.js";
import { ApiError } from "../../../api/errors.js";
import { Button } from "../../../design/Button.js";
import { Money } from "../../../design/Money.js";
import { SecretField } from "../../../design/SecretField.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { ReadSection, useAdminRead } from "../models/read.js";
import { modelSourcesSnapshot } from "../models/source-order.js";
import { AdminSection, NotConnected } from "../parts.js";
import { useAdminContext } from "../AdminLayout.js";
import { useConnectionChange } from "../ai-spending/connection-change.js";
import { HeldConnection } from "../ai-spending/HeldConnection.js";
import { useProductAiSend } from "../product-ai/ProductAiScreen.js";
import { Vertex } from "../product-ai/Vertex.js";
import { isVertexRefusalReason } from "../product-ai/vertex-guide.js";
import { LessonsSwitch } from "./LessonsSwitch.js";

const reader = { parse: readLearningAi };
const PAYER_SOURCE: Partial<Record<LearningProvider, AgentAiSource>> = { anthropic: "anthropic_key", openai: "openai_key", openrouter: "openrouter_key" };
const when = (ms: number) => viewerTime(new Date(ms), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The Coding AI source whose one form the merged list shows (CodingAiSources; "none": a source with its own form elsewhere, only the Lessons status); absent: every key's card at once, as the page was. */
export type CodingKeyChoice = LearningProvider | "vertex" | "none";
/** Said when Remove is pressed on the key that pays for the company's AI: nothing is sent, and the next step is named. */
export const KEY_PAYS_WORDS = "This key pays for your AI. Choose who pays first (Change spending), then remove it.";
export function CompanyKeyConnections({ choice, introduced = true }: { choice?: CodingKeyChoice; /** false: the caller's list already says what this is. */ introduced?: boolean } = {}) {
 const read = useAdminRead("learning-ai", LEARNING_AI_PATH, reader, { stable: true });
 return <section>{introduced && <p className="rv-muted">Rovara's agents use this to write, review and test code in every project. Connect your own (Rovara's own AI needs no key): Anthropic, OpenAI, OpenRouter, Google AI Studio, Google Vertex AI, AWS Bedrock, or an OpenAI-compatible address. Hosted learning and answers currently need Anthropic. These keys are never used for your projects' own AI calls (AI your app uses (for testing)).</p>}
  {read.isError && isNotConnected(read.error) && read.error instanceof ApiError && read.error.status === 501 ? <AdminSection title="Learning AI key"><NotConnected what="Learning AI keys" /></AdminSection>
   : <ReadSection read={read} label="Company AI keys">{settings => <Settings settings={settings} reload={() => { void read.refetch(); }} {...(choice === undefined ? {} : { choice })} />}</ReadSection>}
 </section>;
}

function Settings({ settings, reload, choice }: { settings: LearningAiRead; reload: () => void; choice?: CodingKeyChoice }) {
 const query = useQueryClient();
 const context = useAdminContext();
 const change = useConnectionChange({ path: `${LEARNING_AI_PATH}/key`, readPath: LEARNING_AI_PATH, reader, revision: settings.revision, revisionOf: value => value.revision, reload });
 const { busy, notice } = change;
 // The card the person last pressed in shows the result beside its buttons; a result with no card (a Check on load) shows in the first card.
 const [acted, setActed] = useState<LearningProvider>();
 // The provider whose key was just saved: its card says what happens next (a saved key alone does not make tasks run on it).
 const [saved, setSaved] = useState<LearningProvider>();
 // Whether a saved key's source is in the order: a key is used only when it is.
 const sources = useAdminRead("key-source-order", "/v1/app/org/model-sources", modelSourcesSnapshot, { stable: true });
 // Who pays (the saved choice, or the default): removing that source's key would leave the company's AI with nothing to run on. An unreadable answer blocks nothing.
 const agent = useAdminRead("agent-connection", AGENT_AI_PATH, { parse: readAgentAi }, { stable: true }).data;
 const paying = agent === undefined ? null : agent.source ?? agent.effectiveSource;
 async function send(method: "PUT" | "DELETE", body: Record<string, unknown>, done: string) {
  if (typeof body["provider"] === "string") setActed(body["provider"] as LearningProvider);
  if (await change.send(method, body, done)) {
   setSaved(method === "PUT" ? body["provider"] as LearningProvider : undefined);
   void sources.refetch();
   await query.invalidateQueries({ queryKey: ["ai-spend", context.orgId, context.developerId, context.role, "agent-ai"], exact: true });
   await query.invalidateQueries({ queryKey: ["admin", "lane-c", "learning-ai"] }); reload();
  }
 }
 const noticeCard = acted !== undefined && settings.listed.includes(acted) ? acted : settings.listed[0];
 const reasons = new Map(settings.pauseReasons.map(r => [r.reason, r.message]));
 return <>
  {settings.listed.filter(provider => choice === undefined || choice === provider).map(provider => <Account key={provider} provider={provider} settings={settings} busy={busy} order={provider === saved ? orderOf(provider, sources.data?.order) : undefined} locked={change.held} send={send} pays={paying !== null && PAYER_SOURCE[provider] === paying}
   notice={provider === noticeCard && !change.held ? notice : undefined} held={<HeldConnection change={change} checkLabel={provider === "gemini" ? "Check Gemini key" : `Check ${LEARNING_PROVIDER_LABELS[provider].replace(" (agents only)", "")} key`} showNotice={provider === noticeCard} />} />)}
  {(choice === undefined || choice === "vertex") && <VertexAccount settings={settings} reload={reload} />}
  <AdminSection title="Lessons" note={settings.pausedNow.length === 0 ? "No pause reported; model readiness is checked separately" : "Paused"}>
   <LessonsSwitch settings={settings} reload={reload} />
   {settings.learningCap === undefined ? <p>The learning cap isn't readable here.</p>
    : <p>Lessons may spend up to <b><Money usd={settings.learningCap.monthlyUsdMicros / 1_000_000} /></b> a month on learning{settings.learningCap.companyMonthlyUsdMicros === undefined ? "" : <>, inside the company's monthly cap of <Money usd={settings.learningCap.companyMonthlyUsdMicros / 1_000_000} /></>}. Change it in the company's budgets.</p>}
   {settings.pausedNow.length > 0 && <ul data-testid="paused-now">{settings.pausedNow.map(reason => <li key={reason}><VisibleText text={reasons.get(reason) ?? "Lessons are paused."} /></li>)}</ul>}
   <details><summary>Why lessons can be paused</summary><ul>{settings.pauseReasons.map(r => <li key={r.reason}><VisibleText text={r.message} /></li>)}</ul></details>
  </AdminSection>
 </>;
}

const KEY_SOURCE: Partial<Record<LearningProvider, string>> = { anthropic: "anthropic_key", openai: "openai_key", openrouter: "openrouter_key" };
/** Whether a provider's key is in the source order; undefined for a provider that is no source (Gemini) or while the order is unread. */
const orderOf = (provider: LearningProvider, order: readonly string[] | undefined): "in" | "out" | undefined => KEY_SOURCE[provider] === undefined || order === undefined ? undefined : order.includes(KEY_SOURCE[provider]) ? "in" : "out";
function Account({ provider, settings, busy, locked, send, notice, held, order, pays }: { provider: LearningProvider; /** This key's source is who pays for the company's AI. */ pays: boolean; settings: LearningAiRead; busy: boolean; order: "in" | "out" | undefined; locked: boolean; notice: { ok: boolean; text: string } | undefined; held: ReactNode; send: (method: "PUT" | "DELETE", body: Record<string, unknown>, done: string) => Promise<void> }) {
 const [payBlocked, setPayBlocked] = useState(false);
 const a = settings.accounts[provider], title = LEARNING_PROVIDER_LABELS[provider], label = title.replace(" (agents only)", ""), removed = settings.removed.find(r => r.provider === provider);
 return <AdminSection title={title} note={a.connected ? (a.refusedAt === undefined ? "Connected" : "Refused") : "Not connected"}>
  {a.connected ? <p>A key is connected{a.updatedAt === undefined ? "" : `, last changed ${when(a.updatedAt)}`}. It is never shown here.{a.refusedAt === undefined ? "" : ` ${label} refused it at ${when(a.refusedAt)}: replace it.`}</p>
   : <p>No {label} key is connected.{removed === undefined ? "" : ` The last key was removed; it can be recovered until ${when(removed.recoverUntil)}.`}</p>}
  {settings.lessonsOnly.includes(provider) && <p data-testid={`lessons-only-${provider}`}>{settings.lessonsOnlyWords ?? "Lessons only for now."}</p>}
  {provider === "openrouter" && <p className="rv-muted">Your agents use this key when you choose OpenRouter as their AI source (<Link to="/app/admin/ai-spending">AI and spending &gt; AI source order</Link>). Lessons and answers don't use it.</p>}
  {held}
  {notice !== undefined && <p role={notice.ok ? "status" : "alert"}><VisibleText text={notice.text} /></p>}
  {order !== undefined && notice?.ok === true && <p data-testid="key-in-order">{order === "in" ? "This key is in the order, so tasks can use it." : "This key is not in the order, so tasks won't use it. Use Change order to add it."}</p>}
  <fieldset disabled={busy || locked} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
  <SecretField label={a.connected ? `Replace the ${label} key` : `Paste the ${label} key`} submitLabel={a.connected ? "Replace key" : "Connect key"} allowFile validate={value => keyWhitespaceHint(value) ?? wrongProviderKeyHint(provider, value, settings.listed)} onSubmit={value => send("PUT", { provider, key: value.trim() }, a.connected ? "Key replaced." : "Key connected.")} />
  {a.connected && <p><Button busy={busy} variant="danger" onClick={() => { if (pays) { setPayBlocked(true); return; } setPayBlocked(false); void send("DELETE", { provider }, `${label} key removed.`); }}>Remove {label} key</Button></p>}
  {a.connected && pays && payBlocked && <p role="alert" data-testid={`key-pays-${provider}`}>{KEY_PAYS_WORDS} <Link to="/app/admin/ai-spending#ai-spending">Change spending</Link></p>}
  </fieldset>
 </AdminSection>;
}

/** Vertex AI for Coding AI (AI-STORES V3-5b): the same federation setup and guide as a project's, in the company's learning document. Lessons only until agents can run on it. */
function VertexAccount({ settings, reload }: { settings: LearningAiRead; reload: () => void }) {
 const { busy, notice, send } = useProductAiSend("coding", settings.revision, reload, "learning-ai");
 return <>
  {notice !== undefined && <p role={notice.ok ? "status" : "alert"}><VisibleText text={notice.text} /></p>}
  <Vertex settings={settings} busy={busy} send={send} path={LEARNING_AI_PATH} refusal={notice?.ok === false && isVertexRefusalReason(notice.reason) ? notice.reason : undefined} purpose="coding" />
  <p data-testid="lessons-only-vertex">{settings.lessonsOnlyWords ?? "Lessons only for now."}</p>
 </>;
}
