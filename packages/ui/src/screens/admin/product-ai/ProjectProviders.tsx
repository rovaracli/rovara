// AI your app uses (for testing) (AI-STORES V3-5a): the project's OWN store. One choice of provider, one form each: AWS Bedrock, Anthropic, OpenAI, OpenRouter, Google AI Studio,
// Google Vertex AI, and another OpenAI-compatible address (LiteLLM and others). Coding AI's keys are never used here, and a project never borrows a company key.
// Every change goes through the one product-key send (useProductAiSend), so the refusal words and the refresh are the same on every page that draws this.
import { useMemo, useState } from "react";
import { PROJECT_KEYED_PROVIDERS, parseProjectEndpointModels, type ProductAiRead, type ProjectKeyedProvider } from "../../../api/admin-product-ai.js";
import { keyWhitespaceHint, wrongProviderKeyHint } from "../../../api/admin-learning-ai.js";
import { createApiClient } from "../../../api/client.js";
import { ApiError } from "../../../api/errors.js";
import { useAppHost } from "../../../host.js";
import { Banner } from "../../../design/Banner.js";
import { Button } from "../../../design/Button.js";
import { Badge, Group, Radio, Stack, Text } from "@mantine/core";
import { AI_PROVIDERS } from "./providers.js";
import { SecretField } from "../../../design/SecretField.js";
import { TextArea } from "../../../design/TextArea.js";
import { TextField } from "../../../design/TextField.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { AdminSection } from "../parts.js";
import { Vertex } from "./Vertex.js";
import type { VertexRefusalReason } from "./vertex-guide.js";
import type { ProductAiSend } from "./ProductAiScreen.js";
import { when } from "./when.js";

export type ProviderChoice = "gemini" | "vertex" | "bedrock" | ProjectKeyedProvider;
export const PROVIDER_OPTIONS: ReadonlyArray<{ value: ProviderChoice; label: string }> = [
 { value: "gemini", label: "Google AI Studio (API key)" }, { value: "vertex", label: "Vertex AI (your Google Cloud project)" }, { value: "bedrock", label: "AWS Bedrock (your AWS account)" },
 { value: "anthropic", label: "Anthropic (API key)" }, { value: "openai", label: "OpenAI (API key)" }, { value: "openrouter", label: "OpenRouter (API key)" },
 { value: "endpoint", label: "Another OpenAI-compatible address (LiteLLM and others)" },
];
const TOKEN_NAMES = { anthropic: "Anthropic", openai: "OpenAI", openrouter: "OpenRouter" } as const;

/** The first provider that is connected (so the page opens on what is there), else nothing: the picker asks ("Choose") instead of starting on one provider. */
export function firstChoice(settings: ProductAiRead): ProviderChoice | "" {
 if (settings.key.connected) return "gemini";
 if (settings.vertex.connected) return "vertex";
 if (settings.bedrock.connected) return "bedrock";
 return PROJECT_KEYED_PROVIDERS.find(p => settings.providers[p].connected) ?? "";
}

/** What an admin or maintainer reads first: this project's stop, in the gateway's words, or that the stop could not be read. */
export function PausedLine({ settings }: { settings: ProductAiRead }) {
 const paused = settings.paused;
 const limits = <>
  {settings.companyLimit?.reached === true && <Banner title="Company limit reached" tone="danger"><p role="alert" data-testid="company-limit-reached"><VisibleText text={settings.companyLimit.message} /></p></Banner>}
  {settings.projectLimit !== undefined && <p data-testid="project-limit"><VisibleText text={settings.projectLimit.message} /></p>}
  {settings.companyLimit !== undefined && settings.companyLimit.reached !== true && <p data-testid="company-limit"><VisibleText text={settings.companyLimit.message} /></p>}
 </>;
 if (paused === undefined || paused === null) return limits;
 if ("unknown" in paused) return <><Banner title="Pause status unknown" tone="warning"><p role="status" data-testid="paused-unknown">Couldn't read whether AI is paused for this project. Try again in a moment.</p></Banner>{limits}</>;
 return <><Banner title="AI is paused" tone="danger"><p role="alert" data-testid="paused"><VisibleText text={paused.message} />{paused.since === undefined ? "" : ` Stopped ${when(paused.since)}.`}</p></Banner>{limits}</>;
}

/** The provider picker and the one form it opens. `settings` is the page's read; `send` the one change that page uses. */
export function ProjectProviders({ settings, busy, send, path, refusal, removable = true, initialChoice }: { settings: ProductAiRead; busy: boolean; send: ProductAiSend; path: string; refusal?: VertexRefusalReason | undefined; /** false: the caller draws Remove itself (G2's key rows). */ removable?: boolean; /** Where the chooser starts: "" asks (nothing is chosen for you); absent opens on a connected provider. */ initialChoice?: ProviderChoice | "" }) {
 const [choice, setChoice] = useState<ProviderChoice | "">(() => initialChoice ?? firstChoice(settings));
 return <>
  <PausedLine settings={settings} />
  <ProviderChooser value={choice} onChange={setChoice} canConnectEndpoint={settings.canConnectEndpoint} />
  {choice === "" ? <p>Choose the provider this project's app calls. Each has its own steps.</p>
   : choice === "vertex" ? <Vertex settings={settings} busy={busy} send={send} path={path} refusal={refusal} removable={removable} />
   : choice === "gemini" ? <GeminiKey settings={settings} busy={busy} send={send} path={path} />
   : choice === "bedrock" ? <ProjectBedrock settings={settings} busy={busy} send={send} path={path} />
   : choice === "endpoint" ? <ProjectEndpoint settings={settings} busy={busy} send={send} path={path} />
   : <TokenKey provider={choice} settings={settings} busy={busy} send={send} path={path} />}
 </>;
}

/** The seven providers as choices: nothing is chosen for you, and each says what you need before you start. */
function ProviderChooser({ value, onChange, canConnectEndpoint }: { value: ProviderChoice | ""; onChange: (value: ProviderChoice) => void; canConnectEndpoint: boolean }) {
 return <Radio.Group label="Which provider does this app call?" description="Nothing is chosen for you. Pick the one your app's code already calls." value={value} onChange={next => { const found = AI_PROVIDERS.find(p => p.id === next); if (found !== undefined) onChange(found.id); }}>
  <Stack gap="xs" mt="xs">{AI_PROVIDERS.map(p => <Radio.Card key={p.id} value={p.id} p="sm" radius="md" data-testid={`choose-${p.id}`} aria-label={p.name}>
   <Group wrap="nowrap" align="flex-start" gap="sm"><Radio.Indicator mt={2} />
    <div><Group gap="xs"><Text fw={600} size="sm">{p.name}</Text>{p.adminOnly === true && <Badge size="xs" variant="light" color={canConnectEndpoint ? "gray" : "yellow"}>Company admin</Badge>}</Group><Text size="sm" c="dimmed">{p.need}</Text></div>
   </Group>
  </Radio.Card>)}</Stack>
 </Radio.Group>;
}

type FormProps = { settings: ProductAiRead; busy: boolean; send: ProductAiSend; path: string };

/** Google AI Studio keeps its own words and its original body (no provider field: an older Cloud server takes it too). */
function GeminiKey({ settings, busy, send, path }: FormProps) {
 return <AdminSection title="AI Studio key" note={settings.key.connected ? "Connected" : "Not connected"}>
  {settings.key.connected ? <p>A key is connected{settings.key.updatedAt === undefined ? "" : `, last changed ${when(settings.key.updatedAt)}`}. It is never shown here.{settings.key.refusedAt === undefined ? "" : ` Google refused it at ${when(settings.key.refusedAt)}: replace it.`}</p>
   : <p>No key is connected. The project's app can't call Gemini until one is.{settings.removedUntil === undefined ? "" : ` The last key was removed; it can be recovered until ${when(settings.removedUntil)}.`}</p>}
  <SecretField label={settings.key.connected ? "Replace the key" : "Paste the AI Studio key"} submitLabel={settings.key.connected ? "Replace key" : "Connect key"} validate={value => keyWhitespaceHint(value) ?? wrongProviderKeyHint("gemini", value, ["gemini", "anthropic", "openai", "openrouter"])} onSubmit={value => send("PUT", `${path}/key`, { key: value.trim() }, settings.key.connected ? "Key replaced." : "Key connected.")} />
  {settings.key.connected && <p><Button busy={busy} onClick={() => { void send("DELETE", `${path}/key`, {}, "Key removed. The app can't call Gemini until a key is connected again."); }}>Remove key</Button></p>}
 </AdminSection>;
}

/** Anthropic, OpenAI and OpenRouter: the project's own key, write-only, tested with the provider before it is saved. */
function TokenKey({ provider, settings, busy, send, path }: FormProps & { provider: keyof typeof TOKEN_NAMES }) {
 const name = TOKEN_NAMES[provider], status = settings.providers[provider];
 return <AdminSection title={`${name} key`} note={status.connected ? (status.refusedAt === undefined ? "Connected" : "Refused") : "Not connected"}>
  {status.connected ? <p>A {name} key is connected{status.updatedAt === undefined ? "" : `, last changed ${when(status.updatedAt)}`}. It is never shown here.{status.refusedAt === undefined ? "" : ` ${name} refused it at ${when(status.refusedAt)}: replace it.`}</p>
   : <p>No {name} key is connected. The project's app can't call {name} until one is. This key is this project's own: your company's coding keys are never used here.{status.removedUntil === undefined ? "" : ` The last key was removed; it can be recovered until ${when(status.removedUntil)}.`}</p>}
  <SecretField label={status.connected ? `Replace the ${name} key` : `Paste the ${name} key`} submitLabel={status.connected ? "Replace key" : "Connect key"} validate={value => keyWhitespaceHint(value) ?? wrongProviderKeyHint(provider, value, ["gemini", "anthropic", "openai", "openrouter"])} onSubmit={value => send("PUT", `${path}/key`, { provider, key: value.trim() }, status.connected ? "Key replaced." : "Key connected.")} />
  {status.connected && <p><Button busy={busy} variant="danger" onClick={() => { void send("DELETE", `${path}/key`, { provider }, `${name} key removed. The app can't call ${name} until a key is connected again.`); }}>Remove {name} key</Button></p>}
 </AdminSection>;
}

/** The project's own OpenAI-compatible address (LiteLLM and others). A company admin connects it; the address and key are sealed together and never shown. */
function ProjectEndpoint({ settings, busy, send, path }: FormProps) {
 const status = settings.providers.endpoint;
 return <AdminSection title="OpenAI-compatible address" note={status.connected ? "Connected" : "Not connected"}>
  {status.connected ? <p>An address is connected{status.updatedAt === undefined ? "" : `, last changed ${when(status.updatedAt)}`}. The address and key are never shown here.</p>
   : <p>No address is connected. Use this for a LiteLLM or any gateway that answers OpenAI's chat calls. The address must be public https on port 443: a gateway inside a private network, or on another port, can't be used. Your gateway must require its key.{status.removedUntil === undefined ? "" : ` The last address was removed; a company admin can recover it until ${when(status.removedUntil)}.`}</p>}
  {!settings.canConnectEndpoint && <p role="note" data-testid="endpoint-admin-only">Only a company admin can connect or replace this address, because the app's prompts are sent to it. A project admin can remove it.</p>}
  {/* The address is sealed with the key and never shown: once a change is saved (the read's time moves) the form starts empty again. */}
  {settings.canConnectEndpoint && <EndpointForm key={`${String(status.updatedAt)}:${String(status.connected)}`} connected={status.connected} busy={busy} send={send} path={path} />}
  {status.connected && <p><Button busy={busy} variant="danger" onClick={() => { void send("DELETE", `${path}/endpoint`, {}, "Address removed. The app can't call it until one is connected again."); }}>Remove address</Button></p>}
 </AdminSection>;
}
function EndpointForm({ connected, busy, send, path }: { connected: boolean; busy: boolean; send: ProductAiSend; path: string }) {
 const [baseUrl, setBaseUrl] = useState(""), [key, setKey] = useState(""), [models, setModels] = useState(""), [problem, setProblem] = useState<string>();
 async function connect() {
  const parsed = parseProjectEndpointModels(models);
  if (parsed === undefined) { setProblem("List 1 to 20 models, one per line: name = provider/catalog-model, or name = $input / $output (dollars per million tokens)."); return; }
  setProblem(undefined);
  try { await send("PUT", `${path}/endpoint`, { baseUrl: baseUrl.trim(), key: key.trim(), models: parsed }, connected ? "Address replaced." : "Address connected."); } finally { setKey(""); }
 }
 return <>
  {problem !== undefined && <p role="alert">{problem}</p>}
  <form data-testid="project-endpoint-form" onSubmit={event => { event.preventDefault(); void connect(); }}>
   <TextField label="Address (https, port 443)" value={baseUrl} onChange={event => { setBaseUrl(event.target.value); }} spellCheck={false} autoComplete="off" />
   <TextField label="Key" type="password" value={key} onChange={event => { setKey(event.target.value); }} spellCheck={false} autoComplete="new-password" />
   <TextArea label="Models, one per line" hint="Name the gateway serves, then the catalog model whose price and limits it uses (name = openai/gpt-5-mini), or your own price in dollars per million input and output tokens (name = $3 / $15). A model with neither is not allowed: no price, no call." value={models} rows={4} spellCheck={false} onChange={event => { setModels(event.target.value); }} />
   <Button type="submit" variant="primary" busy={busy} disabled={baseUrl.trim() === "" || key.trim() === "" || models.trim() === ""}>{connected ? "Replace address" : "Connect address"}</Button>
  </form>
 </>;
}

const BEDROCK_REGION = /^[a-z]{2}(?:-gov)?-[a-z]+-\d$/u;
/** One model per line, `name = model id`. */
function bedrockModels(text: string): Record<string, string> | undefined {
 const out: Record<string, string> = {};
 for (const line of text.split("\n").map(l => l.trim()).filter(l => l !== "")) {
  const at = line.indexOf("="), name = line.slice(0, at).trim(), id = line.slice(at + 1).trim();
  if (at < 1 || name === "" || id === "") return undefined;
  out[name] = id;
 }
 return Object.keys(out).length === 0 || Object.keys(out).length > 20 ? undefined : out;
}
/** The project's OWN Bedrock role (a separate AWS role from the company's): the CloudShell command that makes it, then the role to test and save. */
function ProjectBedrock({ settings, busy, send, path }: FormProps) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 const b = settings.bedrock;
 const [region, setRegion] = useState(b.region ?? ""), [models, setModels] = useState(b.models.map(m => `${m.name} = ${m.id}`).join("\n")), [roleArn, setRoleArn] = useState(b.roleArn ?? "");
 const [command, setCommand] = useState<string>(), [problem, setProblem] = useState<string>();
 const parsed = bedrockModels(models), regionOk = BEDROCK_REGION.test(region.trim());
 async function makeCommand() {
  if (parsed === undefined || !regionOk) return;
  setProblem(undefined); setCommand(undefined);
  try {
   const answer = await api.sendAnswer("POST", `${path}/bedrock/setup`, { region: region.trim(), models: parsed, allowGlobal: false }, { parse: value => value }, { retry: "never" });
   const text = typeof answer === "object" && answer !== null && "command" in answer && typeof answer.command === "string" ? answer.command : undefined;
   if (text === undefined) throw new Error("no command");
   setCommand(text);
  } catch (error) { setProblem(error instanceof ApiError ? error.message : "Couldn't make the setup command. Try again."); }
 }
 return <AdminSection title="AWS Bedrock" note={b.connected ? "Connected" : "Not connected"}>
  {b.connected ? <p>This project's own Bedrock role is connected{b.region === undefined ? "" : ` in ${b.region}`}{b.connectedAt === undefined ? "" : `, since ${when(b.connectedAt)}`}.{b.refusedAt === undefined ? "" : ` AWS refused it at ${when(b.refusedAt)}: test it again.`}</p>
   : <p>No Bedrock role is connected. This is a role of this project's own, not your company's coding role: create a separate role from the command below.{settings.bedrockRemovedUntil === undefined ? "" : ` The last role was removed; it can be recovered until ${when(settings.bedrockRemovedUntil)}.`}</p>}
  {b.models.length > 0 && <ul aria-label="Bedrock models">{b.models.map(m => <li key={m.id}><VisibleText text={`${m.name}: ${m.state}`} /></li>)}</ul>}
  {problem !== undefined && <p role="alert"><VisibleText text={problem} /></p>}
  <TextField label="Bedrock region" value={region} spellCheck={false} onChange={event => { setRegion(event.target.value.trim()); setCommand(undefined); }} {...(region === "" || regionOk ? {} : { error: "A region such as us-west-2." })} />
  <TextArea label="Models, one per line: name = model id" rows={3} value={models} spellCheck={false} onChange={event => { setModels(event.target.value); setCommand(undefined); }} />
  <p><Button busy={busy} disabled={parsed === undefined || !regionOk} onClick={() => { void makeCommand(); }}>Make the AWS setup command</Button></p>
  {command !== undefined && <><p>Have your AWS administrator review and run this command in the AWS account for this project.</p><pre>{command}</pre></>}
  <form onSubmit={event => { event.preventDefault(); if (parsed !== undefined && regionOk && roleArn.trim() !== "") void send("PUT", `${path}/bedrock`, { roleArn: roleArn.trim(), region: region.trim(), models: parsed, allowGlobal: false }, "Bedrock tested and saved."); }}>
   <TextField label="Bedrock role ARN" value={roleArn} spellCheck={false} onChange={event => { setRoleArn(event.target.value.trim()); }} />
   <Button type="submit" variant="primary" busy={busy} disabled={parsed === undefined || !regionOk || roleArn.trim() === ""}>Test and save Bedrock</Button>
  </form>
  {b.connected && <p><Button busy={busy} variant="danger" onClick={() => { void send("DELETE", `${path}/bedrock`, {}, "Bedrock removed. The app can't call it until a role is connected again."); }}>Remove Bedrock role</Button></p>}
 </AdminSection>;
}
