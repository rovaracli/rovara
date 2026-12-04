// "AI your app uses (for testing)": one project's panel, attached under its row. Mode "add" (nothing connected yet) opens the provider chooser with nothing chosen; mode "manage" lists the
// connected providers with when each was last tested, and offers Replace, Remove and Add a provider. Both show the five refusals as cards above the form, and the spending limit in words.
// Every change goes through the one product-key send (useProductAiSend): same paths, bodies, revision and refusal words as before. A typed key is sent once and never shown again.
import { useEffect, useRef, useState } from "react";
import { Anchor, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { productAiPath, readProductAi, type ProductAiRead } from "../../api/admin-product-ai.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useProductAiSend, type ProductAiNotice } from "../admin/product-ai/ProductAiScreen.js";
import { ProjectProviders, type ProviderChoice } from "../admin/product-ai/ProjectProviders.js";
import { AI_PROVIDERS, providerName, providerStates, type ProviderId, type ProviderState } from "../admin/product-ai/providers.js";
import { RefusalCard } from "../admin/product-ai/refusals.js";
import { SpendingLimitCard } from "../admin/product-ai/SpendingLimitCard.js";
import { when } from "../admin/product-ai/when.js";
import { useAdminRead } from '../admin/models/read.js';
import { ReadState } from './ReadState.js';

const REMOVE: Record<ProviderId, { where: string; body: Record<string, unknown>; done: string }> = {
  bedrock: { where: 'bedrock', body: {}, done: "AWS Bedrock removed. The app can't call it until a role is connected again." },
  anthropic: { where: 'key', body: { provider: 'anthropic' }, done: "Anthropic removed. The app can't call it until a key is connected again." },
  openai: { where: 'key', body: { provider: 'openai' }, done: "OpenAI removed. The app can't call it until a key is connected again." },
  openrouter: { where: 'key', body: { provider: 'openrouter' }, done: "OpenRouter removed. The app can't call it until a key is connected again." },
  gemini: { where: 'key', body: {}, done: "Google AI Studio removed. The app can't call Gemini until a key is connected again." },
  vertex: { where: 'vertex', body: {}, done: "Google Vertex AI removed. The app can't call it until it is connected again." },
  endpoint: { where: 'endpoint', body: {}, done: "The address was removed. The app can't call it until one is connected again." },
};

/** What a connected provider says about itself: since when, and the last test. */
export function providerLine(id: ProviderId, state: ProviderState, settings: ProductAiRead): string {
  const name = providerName(id), parts: string[] = [];
  if (id === 'bedrock' && settings.bedrock.region !== undefined) parts.push(`Role connected in ${settings.bedrock.region}${state.changedAt === undefined ? '' : ` since ${when(state.changedAt)}`}.`);
  else parts.push(state.changedAt === undefined ? 'Connected.' : `Connected, last changed ${when(state.changedAt)}.`);
  if (state.test !== undefined) parts.push(`Tested with ${name} ${when(state.test.at)}: ${state.test.result}.`);
  if (state.refusedAt !== undefined) parts.push(`${name} refused it ${when(state.refusedAt)}: replace it.`);
  return parts.join(' ');
}

export function ProjectPanel({ project, mode, approveOpen = false, onClose, onSaved }: { project: string; mode: 'add' | 'manage'; approveOpen?: boolean; onClose: () => void; onSaved: (message: string) => void }) {
 const read = useAdminRead(`product-ai-${project}`, productAiPath(project), { parse: body => { const data = readProductAi(body); if (data.project !== project) throw new Error('Project scope mismatch'); return data; } }, { stable: true });
 return <ReadState read={read} label={`${project} AI settings`} scope="section">{settings => <PanelBody settings={settings} mode={mode} approveOpen={approveOpen} reload={() => { void read.refetch(); }} onClose={onClose} onSaved={onSaved} />}</ReadState>;
}

function PanelBody({ settings, mode, approveOpen, reload, onClose, onSaved }: { settings: ProductAiRead; mode: 'add' | 'manage'; approveOpen: boolean; reload: () => void; onClose: () => void; onSaved: (message: string) => void }) {
 const { busy, notice, send } = useProductAiSend(settings.project, settings.revision, reload);
 const path = productAiPath(settings.project), states = providerStates(settings);
 const connected = AI_PROVIDERS.filter(p => states[p.id].connected === true || states[p.id].refusedAt !== undefined), others = AI_PROVIDERS.filter(p => !connected.includes(p));
 // undefined: the chooser is closed; "": open with nothing chosen; a provider: open on its form (Replace).
 const [adding, setAdding] = useState<ProviderChoice | '' | undefined>(mode === 'add' ? '' : undefined);
 const [closedCard, setClosedCard] = useState<ProductAiNotice>();
 const title = mode === 'add' ? `Add an AI provider to ${settings.project}` : settings.project;
 // The panel opens far below the list: bring it into view and put the cursor on its first provider, so the press visibly did something. Reduced motion jumps instead.
 const card = useRef<HTMLElement>(null);
 useEffect(() => {
  const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  card.current?.scrollIntoView?.({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  card.current?.querySelector<HTMLElement>('[role="radio"]')?.focus({ preventScroll: true });
 }, []);
 // A saved connection closes the panel; the page says what happened and puts the cursor on the row.
 const saved = notice?.ok === true ? notice.change : undefined;
 const reported = useRef<ProductAiNotice>(undefined);
 useEffect(() => {
  if (notice === undefined || reported.current === notice || saved === undefined) return;
  reported.current = notice;
  if (saved.kind === 'saved') { onSaved(`${providerName(saved.provider)} connected to ${settings.project}. Tested with ${providerName(saved.provider)} just now. The key is never shown again.`); onClose(); }
 }, [notice, saved, onSaved, onClose, settings.project]);
 const showCard = notice?.ok === false && notice.refusal !== undefined && closedCard !== notice;
 return <Paper component="section" className="g2-editor" ref={card} withBorder p="md" radius="md" aria-label={title} data-testid="project-panel">
  <Stack gap="md">
   <Group justify="space-between"><Title order={2} size="h3">{title}</Title><Button variant="default" size="xs" onClick={onClose}>Close</Button></Group>
   <Text size="sm" c="dimmed">The app uses this provider when it calls AI while Rovara runs or tests it. The key belongs to this project only: Rovara's coding keys are never used here.</Text>
   {notice !== undefined && !showCard && <Text role={notice.ok ? 'status' : 'alert'} size="sm"><VisibleText text={notice.text} /></Text>}
   {showCard && notice.refusal !== undefined && <RefusalCard code={notice.refusal.code} provider={notice.refusal.provider} consoleLink={AI_PROVIDERS.find(p => p.id === notice.refusal?.provider)?.console} onNext={() => { setClosedCard(notice); }} />}
   {mode === 'manage' && <Stack gap="xs" aria-label="Connected providers" component="section">
    <Title order={3} size="h4">Connected providers</Title>
    {connected.length === 0 ? <Text size="sm">No provider is connected yet.</Text> : connected.map(p => <Group key={p.id} justify="space-between" align="flex-start" wrap="nowrap" data-testid={`connected-${p.id}`}>
     <div><Text fw={600} size="sm">{p.name}</Text><Text size="sm" c="dimmed" data-testid={`line-${p.id}`}>{providerLine(p.id, states[p.id], settings)}</Text></div>
     <Group gap="xs" wrap="nowrap"><Button variant="default" size="xs" aria-label={`Replace ${p.name}`} onClick={() => { setAdding(p.id); }}>Replace</Button>
      <Button variant="default" color="red" size="xs" loading={busy} aria-label={`Remove ${p.name}`} onClick={() => { const r = REMOVE[p.id]; void send('DELETE', `${path}/${r.where}`, r.body, r.done); }}>Remove</Button></Group>
    </Group>)}
    {others.length > 0 && <Text size="sm">Not connected: {others.map(p => p.name).join(', ')}. <Anchor component="button" type="button" size="sm" onClick={() => { setAdding(''); }}>Add one</Anchor>.</Text>}
   </Stack>}
   {adding !== undefined && <Stack gap="sm" key={String(adding)} aria-label="Add or replace a provider" component="section">
    <ProjectProviders settings={settings} busy={busy} send={send} path={path} removable={false} initialChoice={adding} refusal={notice?.ok === false ? notice.reason : undefined} />
    {mode === 'manage' && <Group><Button variant="subtle" size="xs" onClick={() => { setAdding(undefined); }}>Cancel</Button></Group>}
   </Stack>}
   <SpendingLimitCard settings={settings} busy={busy} send={send} approveOpen={approveOpen} />
  </Stack>
 </Paper>;
}
