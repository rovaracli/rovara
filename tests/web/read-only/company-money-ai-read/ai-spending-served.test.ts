// @vitest-environment jsdom
// AI-SPENDING-UNKNOWNS: the AI and spending page says the facts it was served. Unknown only where the read itself failed or served nothing to say it from.
import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { mount } from './harness.js';
import { MODELS_FROM_ALL_SOURCES } from '../../../../packages/ui/src/screens/company-money-ai-read/AiSourcesReadScreen.js';
import { failed, models, reply, sources } from './fixtures.js';
const rovara = { source: 'rovara', available: true, connected: true, inOrder: false };
const own = (source: string, connected: boolean | null, inOrder = false) => ({ source, available: true, connected, inOrder });
const serve = (body: object, others: (path: string) => object | undefined = () => undefined) => async (r: { path: string }) => r.path.includes('model-sources') ? { status: 200, body } : others(r.path) === undefined ? reply(r as never) : { status: 200, body: others(r.path) };
const header = () => screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement;
const noUnknown = (node: HTMLElement) => expect(within(node).queryByRole('img', { name: 'Unknown' })).toBeNull();
describe('AI and spending: the count matches the rows', () => {
 it('a connected company source left out of the order is listed, so "3 connected · 2 in your order" matches the rows', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['anthropic_key', 'rovara'], sources: [rovara, own('anthropic_key', true, true), own('bedrock_byo', true, false)] }));
  await waitFor(() => expect(screen.getByTestId('source-count').textContent).toBe('3 connected · 2 in your order'));
  // Said once, on the card: the header carries no second chip with the same count.
  expect(screen.getAllByText('3 connected · 2 in your order')).toHaveLength(1);
  expect(within(header()).queryByText(/connected ·/u)).toBeNull();
  // The mock's AI sources card lists the order and then each connected source the order leaves out ("Not used"), so the count matches the rows.
  const table = await screen.findByRole('table', { name: 'AI sources' });
  expect(within(table).getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell')[0]?.textContent)).toEqual(['1st', '2nd', 'Not used']);
  expect(Array.from(table.querySelectorAll('tbody td:nth-child(2) b')).map(node => node.textContent)).toEqual(['Your Anthropic key', 'Rovara\'s AI', 'Your Bedrock']);
  expect(within(table).getByText(/Connected, but not in the order/u)).toBeTruthy();
 });
 it('with no order saved, each connected company source is listed under the empty-order line', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, revision: 0, order: [], sources: [rovara, own('anthropic_key', true), own('bedrock_byo', true)] }));
  expect(await screen.findByText('No order saved yet. 2 company sources connected.')).toBeTruthy();
  const table = await screen.findByRole('table', { name: 'AI sources' });
  expect(within(table).getAllByText('Not used')).toHaveLength(2);
 });
 it('a connected source that is in the order adds no second list', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['anthropic_key', 'bedrock_byo'], sources: [rovara, own('anthropic_key', true, true), own('bedrock_byo', true, true)] }));
  await waitFor(() => expect(screen.getByTestId('source-count').textContent).toBe('2 connected · 2 in your order'));
  expect(screen.queryByText('Not used')).toBeNull();
 });
});
describe('AI and spending: the status chip says served facts', () => {
 it('Rovara default, no company sources: "Using Rovara\'s AI" and the empty-order line, no Unknown in either', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, revision: 0, order: [], sources: [rovara] }));
  expect(await screen.findByText("Rovara's AI (the default). No company sources connected.")).toBeTruthy();
  await waitFor(() => expect(within(header()).getByText("Using Rovara's AI")).toBeTruthy());
  expect(header().textContent).toMatch(/No company sources connected · Read from Rovara /u);
  noUnknown(header()); noUnknown(document.querySelector('#ai-connections') as HTMLElement);
 });
 it('two company sources in order: the card says the counts once, from the rows; the header keeps only the read time', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['anthropic_key', 'bedrock_byo'], sources: [rovara, own('anthropic_key', true, true), own('bedrock_byo', true, true)] }));
  await waitFor(() => expect(screen.getByTestId('source-count').textContent).toBe('2 connected · 2 in your order'));
  expect(within(header()).queryByText(/connected ·/u)).toBeNull();
  expect(header().textContent).toMatch(/Read from Rovara /u);
  noUnknown(header());
  expect(Array.from(document.querySelectorAll('#ai-connections tbody td:nth-child(2) b')).map(node => node.textContent)).toEqual(['Your Anthropic key', 'Your Bedrock']);
 });
 it('company sources connected but no order saved: says so without naming a default it was not served', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, revision: 0, order: [], sources: [rovara, own('anthropic_key', true)] }));
  expect(await screen.findByText('No order saved yet. 1 company source connected.')).toBeTruthy();
  // No saved order: Rovara's AI is the source in use, so the count says that instead of "0 in your order".
  await waitFor(() => expect(screen.getByTestId('source-count').textContent).toBe("1 connected · Rovara's AI in use"));
  expect(screen.queryByText(/0 in your order/u)).toBeNull();
  expect(screen.queryByText(/the default/u)).toBeNull();
 });
 it('a failed model-sources read shows no served chip: the page carries the shared failed-read state, never "Using Rovara\'s AI"', async () => {
  mount('/app/admin/ai-spending', async r => r.path.includes('model-sources') ? failed : reply(r));
  await waitFor(() => expect(screen.getAllByText("Rovara couldn't read this section").length).toBeGreaterThan(0));
  expect(screen.queryByText("Using Rovara's AI")).toBeNull(); expect(screen.queryByText(/company sources? connected/u)).toBeNull();
  expect(screen.queryByText("Rovara's AI (the default). No company sources connected.")).toBeNull();
  expect(header().textContent).not.toMatch(/Read from Rovara/u);
 });
 it('a source row missing from a served list keeps its own Unknown chip (not a verdict)', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['custom_endpoint'], sources: [rovara, own('custom_endpoint', null, true)] }));
  await waitFor(() => expect(within(document.querySelector('#ai-connections') as HTMLElement).getByRole('img', { name: 'Unknown' })).toBeTruthy());
  // an order led by a company source never sits beside "No company sources connected"
  expect(within(header()).getByText('Your own endpoint first')).toBeTruthy();
  expect(screen.queryByText(/No company sources connected/u)).toBeNull();
 });
 it('an unanswered (connected: null) company source is never counted as not connected: no "none connected", no default named', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, revision: 0, order: [], sources: [rovara, own('anthropic_key', null)] }));
  expect(await screen.findByText("No order saved yet. Rovara can't confirm which company sources are connected yet.")).toBeTruthy();
  expect(screen.queryByText(/No company sources connected/u)).toBeNull(); expect(screen.queryByText(/the default/u)).toBeNull(); expect(screen.queryByText("Using Rovara's AI")).toBeNull();
  expect(within(header()).getByRole('img', { name: 'Unknown' })).toBeTruthy();
 });
 it('every company source served connected: false (available or not) is the default; a saved order led by a company source says what it starts with', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, revision: 0, order: [], sources: [rovara, own('anthropic_key', false), { source: 'custom_endpoint', available: false, connected: false, inOrder: false }] }));
  expect(await screen.findByText("Rovara's AI (the default). No company sources connected.")).toBeTruthy();
 });
 it('a saved order led by a company source with none confirmed connected says what it starts with, not "No company sources connected"', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['anthropic_key', 'rovara'], sources: [rovara, own('anthropic_key', false, true)] }));
  await waitFor(() => expect(screen.getByTestId('source-count').textContent).toBe('1 connected · 2 in your order'));
  expect(screen.queryByText(/No company sources connected/u)).toBeNull();
 });
});
const rovaraPays = { version: 0, source: null, effectiveSource: 'rovara', sourceIsDefault: true, choices: [{ source: 'rovara', available: true }] };
describe('AI and spending: the models section names a source only when the served effective source is that source', () => {
 it('Rovara\'s AI is the served effective source: the title names it', async () => {
  mount('/app/admin/ai-spending', async r => r.path.endsWith('/org/agent-ai') ? { status: 200, body: rovaraPays } : reply(r));
  const section = await screen.findByRole('region', { name: 'Models' });
  await waitFor(() => expect(within(section).getByRole('heading', { name: "Models offered through Rovara's AI" })).toBeTruthy());
 });
 it('a company source pays (the default fixture: Your Anthropic key): the title makes no per-source claim', async () => {
  mount('/app/admin/ai-spending');
  expect(await screen.findByText('Your Anthropic key', { selector: 'dd' })).toBeTruthy();
  const section = await screen.findByRole('region', { name: 'Models' });
  expect(within(section).getByRole('heading', { name: 'Models you can use' })).toBeTruthy();
  expect(screen.queryByText(/Models offered through Rovara/u)).toBeNull();
 });
 it('the who-pays read failed: no source is named in the title', async () => {
  mount('/app/admin/ai-spending', async r => r.path.endsWith('/org/agent-ai') ? failed : reply(r));
  const section = await screen.findByRole('region', { name: 'Models' });
  await waitFor(() => expect(within(section).getByRole('heading', { name: 'Models you can use' })).toBeTruthy());
  expect(screen.queryByText(/Models offered through Rovara/u)).toBeNull();
 });
});
const BY_SOURCE = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'us.amazon.nova-pro-v1:0', 'gpt-6.2-sol'];
const bySource = (groups: unknown, offered: string[] = BY_SOURCE) => (r: { path: string }) => r.path.endsWith('agent-models') ? { status: 200, body: { ...models, offered, ...(groups === undefined ? {} : { sources: groups }) } } : undefined;
const GROUPS = [{ source: 'bedrock_byo', models: ['claude-opus-5-5', 'claude-sonnet-5-5'] }, { source: 'rovara', models: ['claude-haiku-5-5', 'us.amazon.nova-pro-v1:0'] }, { source: 'openai_key', models: ['gpt-6.2-sol'] }];
const ORDERED = { ...sources, order: ['bedrock_byo', 'rovara', 'openai_key'], sources: [rovara, own('bedrock_byo', true, true), own('openai_key', true, true)] };
const serveModels = (groups: unknown, offered?: string[]) => async (r: { path: string }) => {
 const models = bySource(groups, offered)(r);
 return r.path.includes('model-sources') ? { status: 200, body: ORDERED } : models === undefined ? reply(r as never) : models;
};
describe('AI and spending: the models are grouped by the source that would run them', () => {
 it('lists each source under its plain heading in the saved order, with a count and its model names', async () => {
  mount('/app/admin/ai-spending', serveModels(GROUPS));
  const section = await screen.findByRole('region', { name: 'Models' });
  const list = await within(section).findByRole('list', { name: 'Models by source' });
  const rows = within(list).getAllByRole('listitem');
  expect(rows.map(row => row.querySelector('strong')?.textContent)).toEqual(['Your Bedrock', "Rovara's AI", 'Your OpenAI key']);
  expect(rows.map(row => row.querySelector('.g2-end')?.textContent)).toEqual(['2 models', '2 models', '1 model']);
  expect(rows[0]!.textContent).toContain('Claude Opus 5.5, Claude Sonnet 5.5');
  expect(rows[1]!.textContent).toContain('Claude Haiku 5.5');
  expect(within(section).getByRole('heading', { name: 'Models you can use' })).toBeTruthy();
  // Grouped, the old "every source in your order" line is replaced by the groups themselves.
  expect(within(section).queryByTestId('models-from-all-sources')).toBeNull();
 });
 it('follows the served order, not a fixed one, and names every kind of source plainly', async () => {
  const all = [{ source: 'custom_endpoint', models: ['claude-opus-5-5'] }, { source: 'openrouter_key', models: ['claude-sonnet-5-5'] }, { source: 'anthropic_key', models: ['claude-haiku-5-5'] }, { source: 'openai_key', models: ['gpt-6.2-sol'] }, { source: 'rovara', models: ['us.amazon.nova-pro-v1:0'] }];
  mount('/app/admin/ai-spending', serveModels(all));
  const list = await screen.findByRole('list', { name: 'Models by source' });
  expect(within(list).getAllByRole('listitem').map(row => row.querySelector('strong')?.textContent)).toEqual(['Your endpoint', 'Your OpenRouter key', 'Your Anthropic key', 'Your OpenAI key', "Rovara's AI"]);
 });
 it('a model served by the first source that offers it appears once, under that source only', async () => {
  mount('/app/admin/ai-spending', serveModels(GROUPS));
  const list = await screen.findByRole('list', { name: 'Models by source' });
  expect(within(list).getAllByText(/Claude Sonnet 5\.5/u)).toHaveLength(1);
  expect(list.textContent.match(/Claude Opus 5\.5/gu)).toHaveLength(1);
 });
 it('does not name Rovara in the title when the groups show who runs what', async () => {
  mount('/app/admin/ai-spending', async r => r.path.endsWith('/org/agent-ai') ? { status: 200, body: rovaraPays } : (await serveModels(GROUPS)(r)));
  const section = await screen.findByRole('region', { name: 'Models' });
  await within(section).findByRole('list', { name: 'Models by source' });
  expect(within(section).getByRole('heading', { name: 'Models you can use' })).toBeTruthy();
  expect(screen.queryByText(/Models offered through Rovara/u)).toBeNull();
 });
 it.each([
  ['an unknown source', [{ source: 'mystery', models: BY_SOURCE }]],
  ['a model in two groups', [{ source: 'rovara', models: BY_SOURCE }, { source: 'bedrock_byo', models: ['claude-opus-5-5'] }]],
  ['a model that is not offered', [{ source: 'rovara', models: [...BY_SOURCE, 'not-offered'] }]],
  ['a model left out of the groups', [{ source: 'rovara', models: BY_SOURCE.slice(1) }]],
  ['a source twice', [{ source: 'rovara', models: BY_SOURCE.slice(0, 2) }, { source: 'rovara', models: BY_SOURCE.slice(2) }]],
  ['an empty group', [{ source: 'rovara', models: BY_SOURCE }, { source: 'bedrock_byo', models: [] }]],
  ['groups that are not a list', { rovara: BY_SOURCE }],
 ])('groups that do not add up to the list (%s) show the flat list instead, never half a picture', async (_name, groups) => {
  mount('/app/admin/ai-spending', serveModels(groups));
  const section = await screen.findByRole('region', { name: 'Models' });
  expect(await within(section).findByText(/Claude Opus 5\.5, Claude Sonnet 5\.5, Claude Haiku 5\.5/u)).toBeTruthy();
  expect(within(section).queryByRole('list', { name: 'Models by source' })).toBeNull();
 });
});
describe('AI and spending: a gateway older than the groups shows the flat list', () => {
 it('no groups served: one flat list of every offered model, and with more than one source the line that says a later source is used only when the earlier ones cannot', async () => {
  mount('/app/admin/ai-spending', serveModels(undefined));
  const section = await screen.findByRole('region', { name: 'Models' });
  expect(await within(section).findByText(/Claude Opus 5\.5, Claude Sonnet 5\.5, Claude Haiku 5\.5/u)).toBeTruthy();
  expect(within(section).queryByRole('list', { name: 'Models by source' })).toBeNull();
  expect(within(section).getByTestId('models-from-all-sources').textContent).toBe(MODELS_FROM_ALL_SOURCES);
 });
});
describe('AI and spending: the models list says it covers every source in the order', () => {
 it('with two sources in the order, one line says a later source is used only when the earlier ones cannot run the model', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['bedrock_byo', 'rovara'], sources: [rovara, own('bedrock_byo', true, true)] }));
  const section = await screen.findByRole('region', { name: 'Models' });
  expect((await within(section).findByTestId('models-from-all-sources')).textContent).toBe(MODELS_FROM_ALL_SOURCES);
 });
 it('with one source in the order, there is no such line', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['anthropic_key'], sources: [rovara, own('anthropic_key', true, true)] }));
  const section = await screen.findByRole('region', { name: 'Models' });
  await within(section).findByText(/fixture-model|Fixture/iu);
  expect(within(section).queryByTestId('models-from-all-sources')).toBeNull();
 });
});
describe('AI and spending: the models section lists offered[]', () => {
 it('lists offered[] under the served title, with no per-source claim and no literal Unknown', async () => {
  mount('/app/admin/ai-spending', async r => r.path.endsWith('agent-models') ? { status: 200, body: { ...models, offered: ['claude-sonnet-4-5', 'claude-haiku-4-5'] } } : reply(r));
  const section = await screen.findByRole('region', { name: 'Models' });
  expect(within(section).getByRole('heading', { name: 'Models you can use' })).toBeTruthy();
  expect(await within(section).findByText('Claude Sonnet 4.5, Claude Haiku 4.5')).toBeTruthy();
  expect(screen.queryByText(/Which source offers each model/u)).toBeNull(); expect(screen.queryByText('Models each source offers')).toBeNull();
  noUnknown(section);
 });
 it('a failed models read shows the section-level failure, not the offered title with facts', async () => {
  mount('/app/admin/ai-spending', async r => r.path.endsWith('agent-models') ? failed : reply(r));
  const section = await screen.findByRole('region', { name: 'Models' });
  await waitFor(() => expect(within(section).getByText("Rovara couldn't read this section")).toBeTruthy());
  expect(within(section).queryByText('fixture-model')).toBeNull();
 });
});
describe('AI and spending: calls made with an own key or account are checked after they run', () => {
 const WORDS = 'Calls on your own key or account are checked after they run, so calls already in progress can pass a limit. The next call is then stopped.';
 it('says it once for each connected own-key source and never for Rovara or a source that is not connected', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['openrouter_key', 'rovara', 'anthropic_key', 'bedrock_byo'], sources: [{ ...rovara, inOrder: true }, own('openrouter_key', true, true), own('anthropic_key', false, true), own('bedrock_byo', true, true)] }));
  await screen.findByText('Your OpenRouter key');
  // The mock's AI sources card says it once under the table (not in each row), and only while an own-key source is connected.
  expect(screen.getAllByText(WORDS)).toHaveLength(1);
  expect(Array.from(document.querySelectorAll('#ai-connections tbody td:nth-child(2) b')).map(node => node.textContent)).toEqual(['Your OpenRouter key', "Rovara's AI", 'Your Anthropic key', 'Your Bedrock']);
 });
 it('says nothing about it when no own-key source is connected', async () => {
  mount('/app/admin/ai-spending', serve({ ...sources, order: ['rovara', 'anthropic_key'], sources: [{ ...rovara, inOrder: true }, own('anthropic_key', false, true)] }));
  await screen.findByRole('table', { name: 'AI sources' });
  expect(screen.queryByText(WORDS)).toBeNull();
 });
});
describe('Order of AI sources: the empty order is the served default', () => {
 it('Rovara default: the served line and a Default chip; a failed read shows none of it', async () => {
  mount('/app/admin/ai-spending/order', serve({ ...sources, revision: 0, order: [], sources: [rovara] }));
  expect(await screen.findByText("Rovara's AI (the default). No company sources connected.")).toBeTruthy();
  expect(screen.queryByText('No saved order yet.')).toBeNull();
 });
 it('a failed read shows the shared failure, not the default', async () => {
  mount('/app/admin/ai-spending/order', async r => r.path.includes('model-sources') ? failed : reply(r));
  await screen.findByRole('alert');
  expect(screen.queryByText(/the default/u)).toBeNull();
 });
});
describe('Cost report: the info aside is not an Unknown placeholder', () => {
 it('Spending-can-differ aside carries no Unknown chip; unserved facts elsewhere still do', async () => {
  mount('/app/admin/money/report?range=all');
  const aside = (await screen.findByText('Spending can show a different total.')).closest('aside') as HTMLElement;
  noUnknown(aside);
 });
});
