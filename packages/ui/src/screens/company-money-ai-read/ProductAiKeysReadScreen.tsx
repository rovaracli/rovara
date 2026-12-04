import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { Badge, Button, Collapse, Group, Paper, Stack, Table, Text, TextInput, Title, VisuallyHidden } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { AppProjectLifecycleSchema } from '@agentx/contracts/web';
import { PageHeader } from '../../design/PageHeader.js';
import { VisibleText } from '../../design/VisibleText.js';
import { PROJECT_NAME } from '../../api/admin-product-ai.js';
import { servedReadState } from '../../api/served-read.js';
import { useNav } from '../account/use-nav.js';
import { AI_PROVIDERS, COLUMN_NAME, connectedIds, providerName, refusedIds, type ProviderState } from '../admin/product-ai/providers.js';
import { ProjectPanel } from './ProjectPanel.js';
import { ReadState, ReadSurface } from './ReadState.js';
import { HeldLine, readTime } from './Parts.js';
import { PROJECTS_PATH, accessLost, freshFacts, productAiPath, productReader, reportReader, useMoneyAiRead, useMoneyAiReads } from './read-model.js';
type Product = ReturnType<ReturnType<typeof productReader>['parse']>;
type Life = ReturnType<typeof AppProjectLifecycleSchema.parse>;

/** Why a project the report knows is not in the person's side menu, in the words the facts allow. Undefined while it is being read. */
export function otherReason(life: UseQueryResult<Life>): string | undefined {
 const data = freshFacts(life);
 if (data !== undefined) return data.status === 'archived' ? 'Archived' : 'Not in your side menu';
 return life.isError ? 'Not yours: you are not a member of it, or it no longer exists' : undefined;
}

type Summary = { kind: 'unread' } | { kind: 'refused'; names: string[] } | { kind: 'none' } | { kind: 'connected'; count: number };
function summaryOf(item: Product | undefined): Summary {
 if (item === undefined) return { kind: 'unread' };
 const refused = refusedIds(item.states);
 if (refused.length > 0) return { kind: 'refused', names: refused.map(providerName) };
 const connected = connectedIds(item.states).length;
 return connected > 0 ? { kind: 'connected', count: connected } : AI_PROVIDERS.every(p => item.states[p.id].connected === false) ? { kind: 'none' } : { kind: 'unread' };
}
const summaryText = (summary: Summary): string => summary.kind === 'unread' ? 'Not read' : summary.kind === 'none' ? 'No provider yet' : summary.kind === 'connected' ? `${String(summary.count)} connected` : `Needs attention: ${summary.names.join(' and ')} refused the connection`;

const Mark = ({ d }: { d: string }) => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>;
/** One provider's status as an icon plus a word: never colour alone. */
function Status({ state, withWord = false }: { state: ProviderState; withWord?: boolean }) {
 const refused = state.refusedAt !== undefined, word = state.connected === null ? 'not read' : refused ? 'refused' : state.connected ? 'connected' : 'not connected';
 const color = refused ? 'red' : state.connected === true ? 'green' : 'gray';
 const icon = refused ? 'm4 4 8 8m0-8-8 8' : state.connected === true ? 'm3 8 3 3 7-7' : 'M5 8h6';
 return <Group gap={4} wrap="nowrap" component="span" c={color}><Mark d={icon} />{withWord ? <Text component="span" size="sm">{word}</Text> : <VisuallyHidden>{word}</VisuallyHidden>}</Group>;
}

function actionOf(summary: Summary): { label: string; primary: boolean; mode: 'add' | 'manage' } | undefined {
 return summary.kind === 'unread' ? undefined : summary.kind === 'none' ? { label: 'Add a provider', primary: true, mode: 'add' } : summary.kind === 'refused' ? { label: 'Fix', primary: false, mode: 'manage' } : { label: 'Manage', primary: false, mode: 'manage' };
}

/** The Project column never gets narrower than this: names and the lines under them ("No provider yet", "1 connected") wrap at hyphens and spaces, never letter by letter. The table scrolls sideways instead. */
export const PROJECT_COLUMN_MIN = 200;
interface RowProps { name: string; read: UseQueryResult<Product>; note?: string | undefined; wide: boolean; onOpen: (project: string, mode: 'add' | 'manage') => void; panel?: ReactNode }
function ProjectRow({ name, read, note, wide, onOpen, panel }: RowProps) {
 const item = freshFacts(read), summary = summaryOf(item), action = actionOf(summary);
 const [all, setAll] = useState(false);
 const unreadable = item === undefined;
 const extras = item === undefined ? undefined : <>
  {item.companyLimitReached !== undefined && <Text size="sm" c="red" role="alert" data-testid="row-company-limit"><VisibleText text={item.companyLimitReached} /></Text>}
  {item.paused !== undefined && item.paused !== null && <Text size="sm" c="red" role={'unknown' in item.paused ? 'status' : 'alert'} data-testid="row-paused"><VisibleText text={'unknown' in item.paused ? "Couldn't read whether AI is paused for this project." : item.paused.message} /></Text>}
 </>;
 const title = <Stack gap={2}>
  <Text fw={600} component="span">{name}</Text>
  {note !== undefined && <Badge variant="light" color="gray" size="sm" w="fit-content" data-testid={`note-${name}`}>{note}</Badge>}
  <Text size="sm" c={summary.kind === 'refused' ? 'red' : 'dimmed'} component="span" data-testid={`summary-${name}`}>{unreadable ? (read.isError && !accessLost(read) ? "This project's AI status could not be read." : accessLost(read) ? '' : 'Reading…') : summaryText(summary)}</Text>
  {unreadable && accessLost(read) && <ReadState read={read} label={`${name} AI status`} scope="section">{() => null}</ReadState>}
  {extras}
 </Stack>;
 const button = action === undefined ? undefined : <Button size="sm" variant={action.primary ? 'filled' : 'default'} aria-label={`${action.label}: ${name}`} onClick={() => { onOpen(name, action.mode); }}>{action.label}</Button>;
 if (wide) return <>
  <Table.Tr id={`ai-row-${name}`} tabIndex={-1} data-testid={`row-${name}`}>
   <Table.Td miw={PROJECT_COLUMN_MIN} data-testid={`project-cell-${name}`} style={{ overflowWrap: 'break-word', wordBreak: 'normal' }}>{title}</Table.Td>
   {AI_PROVIDERS.map(p => <Table.Td key={p.id} ta="center">{item === undefined ? <VisuallyHidden>not read</VisuallyHidden> : <Status state={item.states[p.id]} />}</Table.Td>)}
   <Table.Td ta="right">{button}</Table.Td>
  </Table.Tr>
  {panel !== undefined && <Table.Tr><Table.Td colSpan={AI_PROVIDERS.length + 2}>{panel}</Table.Td></Table.Tr>}
 </>;
 return <Paper withBorder p="sm" radius="md" id={`ai-row-${name}`} tabIndex={-1} data-testid={`row-${name}`}>
  <Stack gap="xs">
   {title}
   {item !== undefined && <><Button variant="subtle" size="compact-sm" w="fit-content" aria-expanded={all} onClick={() => { setAll(!all); }}>{all ? 'Hide all 7' : 'Show all 7 providers'}</Button>
    <Collapse expanded={all}><Stack gap={4}>{AI_PROVIDERS.map(p => <Group key={p.id} justify="space-between"><Text size="sm">{p.name}</Text><Status state={item.states[p.id]} withWord /></Group>)}</Stack></Collapse></>}
   {button}
   {panel}
  </Stack>
 </Paper>;
}

function ProjectList({ names, reads, notes, wide, open, onOpen, panel, label }: { names: string[]; reads: UseQueryResult<Product>[]; notes?: (string | undefined)[]; wide: boolean; open: string; onOpen: RowProps['onOpen']; panel: ReactNode; label: string }) {
 const rows = names.map((name, index) => <ProjectRow key={name} name={name} read={reads[index]!} note={notes?.[index]} wide={wide} onOpen={onOpen} panel={open === name ? panel : undefined} />);
 return wide
  ? <Table.ScrollContainer minWidth={PROJECT_COLUMN_MIN + 700}><Table verticalSpacing="sm" aria-label={label}>
   <Table.Thead><Table.Tr><Table.Th miw={PROJECT_COLUMN_MIN}>Project</Table.Th>{AI_PROVIDERS.map(p => <Table.Th key={p.id} ta="center">{COLUMN_NAME[p.id]}</Table.Th>)}<Table.Th><VisuallyHidden>Action</VisuallyHidden></Table.Th></Table.Tr></Table.Thead>
   <Table.Tbody>{rows}</Table.Tbody></Table></Table.ScrollContainer>
  : <Stack gap="sm" aria-label={label}>{rows}</Stack>;
}

/** Open a project's panel by its name, also one the lists do not show. Same name rule as the project page; nothing is read until a valid name is opened. */
function OpenProject({ onOpen }: { onOpen: (project: string) => void }) {
 const [typed, setTyped] = useState(''), name = typed.trim(), valid = PROJECT_NAME.test(name);
 return <Stack component="section" gap="xs" aria-label="Open a project" mt="md">
  <Title order={3} size="h4">Open a project by name</Title>
  <form onSubmit={event => { event.preventDefault(); if (valid) onOpen(name); }}><Group align="flex-end" gap="sm">
   <TextInput label="Project" description="The project's name, as on the Projects page." value={typed} onChange={event => { setTyped(event.currentTarget.value); }} error={typed !== '' && !valid ? 'Lowercase letters, digits and hyphens, starting with a letter.' : undefined} />
   <Button type="submit" variant="default" disabled={!valid}>Open</Button>
  </Group></form>
 </Stack>;
}

const Legend = () => <Group gap="lg" aria-label="Legend" mt="xs"><Group gap={4}><Status state={{ connected: true }} withWord /></Group><Group gap={4}><Status state={{ connected: true, refusedAt: 0 }} withWord /><Text size="sm" c="dimmed">(needs a new key)</Text></Group><Group gap={4}><Status state={{ connected: false }} withWord /></Group><Text size="sm" c="dimmed">One project can use several providers at once.</Text></Group>;

/** AI your app uses (for testing): one row per project in your side menu, with all seven providers at a glance; projects the report knows but your menu does not are listed apart, with the reason. */
export function ProductAiKeysReadScreen() {
 const [params] = useSearchParams();
 const given = params.get('project')?.trim() ?? '';
 // A link from the eval card or a project's Settings opens that project's panel.
 const [open, setOpen] = useState<{ name: string; mode: 'add' | 'manage'; n: number; approve: boolean } | undefined>(PROJECT_NAME.test(given) ? { name: given, mode: 'manage', n: 0, approve: params.get('manage') !== '1' } : undefined);
 const [announced, setAnnounced] = useState<string>();
 const lastOpened = useRef<string | undefined>(PROJECT_NAME.test(given) ? given : undefined);
 const wide = useMediaQuery('(min-width: 768px)', true, { getInitialValueInEffect: false });
 const list = useMoneyAiRead('product-projects', PROJECTS_PATH, reportReader);
 const nav = useNav(), reported = freshFacts(list)?.projects ?? [];
 // One list, from one source: the side menu's own projects. The report also lists projects that are gone, archived, or not yours: they sit under their own heading.
 const menu = (nav?.projects ?? []).map(item => item.name).filter(name => PROJECT_NAME.test(name));
 const others = reported.filter(name => PROJECT_NAME.test(name) && !menu.includes(name)).sort((a, b) => a.localeCompare(b, 'en'));
 const reads = useMoneyAiReads('product', menu.map(name => ({ path: productAiPath(name), reader: productReader(name) })));
 const otherReads = useMoneyAiReads('product-other', others.map(name => ({ path: productAiPath(name), reader: productReader(name) })));
 const lives = useMoneyAiReads('product-life', others.map(name => ({ path: `/v1/app/projects/${encodeURIComponent(name)}/lifecycle`, reader: { parse: (body: unknown) => AppProjectLifecycleSchema.parse(body) } })));
 const items = reads.map(read => freshFacts(read));
 const summaries = items.map(summaryOf);
 const withProvider = summaries.filter(s => s.kind === 'connected' || s.kind === 'refused').length, attention = summaries.filter(s => s.kind === 'refused').length;
 const allRead = summaries.every(s => s.kind !== 'unread');
 const stale = [list, ...reads, ...otherReads].some(read => servedReadState<unknown>(read).staleSince !== undefined);
 const onOpen = (name: string, mode: 'add' | 'manage') => { lastOpened.current = name; setOpen(current => ({ name, mode, n: (current?.n ?? 0) + 1, approve: false })); };
 const onClose = () => { setOpen(undefined); const name = lastOpened.current; window.setTimeout(() => { if (name !== undefined) document.getElementById(`ai-row-${name}`)?.focus(); }, 0); };
 const onSaved = (message: string) => { setAnnounced(message); };
 useEffect(() => { if (announced !== undefined) { const timer = window.setTimeout(() => { setAnnounced(undefined); }, 12_000); return () => { window.clearTimeout(timer); }; } return undefined; }, [announced]);
 const panel = open === undefined ? null : <ProjectPanel key={`${open.name}:${String(open.n)}`} project={open.name} mode={open.mode} approveOpen={open.approve} onClose={onClose} onSaved={onSaved} />;
 const shown = open !== undefined && (menu.includes(open.name) || others.includes(open.name));
 const description = freshFacts(list) === undefined || nav === undefined ? undefined : [`${String(menu.length)} ${menu.length === 1 ? 'project' : 'projects'}`, ...(allRead ? [`${String(withProvider)} with a provider`, ...(attention > 0 ? [`${String(attention)} needs attention`] : [])] : []), ...(stale ? [] : [`Read from Rovara ${readTime(list.dataUpdatedAt)}`])].join(' · ');
 return <>
  <PageHeader title="AI your app uses (for testing)" breadcrumbs={[{ label: 'Company', href: '/app/admin' }]} {...(description === undefined ? {} : { description })} focusOnMount />
  <ReadSurface reads={[list, ...reads, ...otherReads]}>
  <ReadState read={list} label="Product keys">{() => <Stack gap="md">
   <Text size="sm" c="dimmed">Your app uses this when it calls AI while Rovara runs or tests it. Each project connects its own provider. Rovara's coding keys are never used here. Keys are write-only: Rovara uses them but never shows them. The AI Rovara uses to write and review code is under <Link to="/app/admin/ai-spending">AI</Link>.</Text>
   {announced !== undefined && <Text role="status" size="sm" fw={600} data-testid="ai-announce">{announced}</Text>}
   {nav === undefined ? <HeldLine role="status">Reading your projects…</HeldLine>
    : menu.length === 0 && others.length === 0 ? <Paper withBorder p="md" radius="md" data-testid="no-projects"><Stack gap="xs"><Title order={3} size="h4">No projects yet</Title><Text size="sm">AI providers are connected per project. Onboard a project first, then come back here.</Text><Button component={Link} to="/app/onboard" w="fit-content">Onboard a project</Button></Stack></Paper>
    : <>
     {menu.length === 0 ? <HeldLine role="status">None of your side-menu projects to show.</HeldLine>
      : <>{summaries.every(s => s.kind === 'none') && allRead && <Paper withBorder p="md" radius="md" data-testid="none-yet"><Title order={3} size="h4">No project can call AI yet</Title><Text size="sm">If your app calls an AI model while Rovara runs or tests it, connect a provider for that project. If it does not, there is nothing to do here.</Text></Paper>}
       <ProjectList names={menu} reads={reads} wide={wide} open={open?.name ?? ''} onOpen={onOpen} panel={panel} label="Projects" /><Legend /></>}
     {others.length > 0 && <Stack gap="xs" component="section" aria-labelledby="other-projects-title" mt="md">
      <Title order={2} size="h3" id="other-projects-title">Other projects (archived or not yours) ({others.length})</Title>
      <Text size="sm" c="dimmed">Rovara has run work for these, but they are not in your side menu. Each says why.</Text>
      <ProjectList names={others} reads={otherReads} notes={lives.map(otherReason)} wide={wide} open={open?.name ?? ''} onOpen={onOpen} panel={panel} label="Other projects" />
     </Stack>}
     {open !== undefined && !shown && panel}
     <OpenProject onOpen={name => { onOpen(name, 'manage'); }} />
    </>}
  </Stack>}</ReadState>
  </ReadSurface>
 </>;
}
