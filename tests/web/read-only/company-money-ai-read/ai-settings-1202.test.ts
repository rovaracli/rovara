// @vitest-environment jsdom
// AI-SETTINGS-BUILD-1202: one test per state of "AI your app uses (for testing)": the five refusals each with their own message and next step, the last-tested line, the spending limit in the project's own numbers,
// the approved-spend line, the phone layout, the entry points (an Admin menu item, a card on the project's Settings tab), and no company-key fallback or support line.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { MemoryRouter } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { mount } from './harness.js';
import { fixtureHost, product, reply, scope } from './fixtures.js';
import { chooseProvider } from '../../support/choose-provider.js';
import { ADMIN_SECTIONS, visibleAdminSections } from '../../../../packages/ui/src/screens/admin/admin-nav.js';
import { AiForAppCard } from '../../../../packages/ui/src/screens/project/AiForAppCard.js';
import { MantineAppearance } from '../../../../packages/ui/src/design/MantineAppearance.js';
import { ThemeProvider } from '../../../../packages/ui/src/theme.js';
import { AppHostProvider, type ApiRequest } from '../../../../packages/ui/src/host.js';
import { createQueryClient } from '../../../../packages/ui/src/api/query.js';
import { REFUSAL_WORDS, refusalCodeOf } from '../../../../packages/ui/src/screens/admin/product-ai/refusals.js';
import { approvalWords, spendingWords } from '../../../../packages/ui/src/screens/admin/product-ai/SpendingLimitCard.js';
import { providerStates } from '../../../../packages/ui/src/screens/admin/product-ai/providers.js';
import { readProductAi } from '../../../../packages/ui/src/api/admin-product-ai.js';

const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const NOW = Date.UTC(2026, 11, 2, 9, 12);
const body = (more: Record<string, unknown> = {}) => ({ ...product, key: { connected: false }, ...more });
function page(read: Record<string, unknown>, write?: (r: ApiRequest) => { status: number; body: unknown }, path = '/app/admin/product-ai?project=web') {
 const sent: ApiRequest[] = [];
 const f = mount(path, async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path.startsWith('/v1/app/projects/web/product-ai')) { if (r.method === 'GET') return { status: 200, body: read }; sent.push(r); return write!(r); }
  return reply(r);
 });
 return { ...f, sent };
}
const addOne = async () => { fireEvent.click(await screen.findByRole('button', { name: 'Add one' })); };
beforeEach(() => localStorage.clear());

describe('the five refusals each say their own thing', () => {
 const refuse = (reason: string, status = 400) => (): { status: number; body: unknown } => ({ status, body: { error: { code: status === 409 ? 'CONFLICT' : 'CONFIG_INVALID', message: 'Fixture words, shown nowhere when a card is.', reason } } });
 const cases = [
  { code: 'refused', provider: 'anthropic', reason: 'key_refused', title: 'Anthropic did not accept this key', next: 'Paste the key again', fill: async () => { fireEvent.change(await screen.findByLabelText('Paste the Anthropic key'), { target: { value: `sk-ant-${'Zq'.repeat(20)}` } }); fireEvent.click(screen.getByRole('button', { name: 'Connect key' })); } },
  { code: 'too_open', provider: 'vertex', reason: 'vertex_too_open', title: 'This Google Cloud setup lets other Rovara companies in', next: 'Back to the Vertex AI guide', fill: async () => { fireEvent.change(await screen.findByLabelText('Google Cloud project ID'), { target: { value: 'acme-evals' } }); fireEvent.change(screen.getByLabelText('Workload identity provider'), { target: { value: '//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/rovara-pool/providers/rovara-aws' } }); fireEvent.click(screen.getByRole('button', { name: 'Test and save' })); } },
  ...(['aws_refused', 'aws_too_open', 'role_in_use'] as const).map(code => ({ code, provider: 'bedrock', reason: code, title: REFUSAL_WORDS[code].title('AWS Bedrock'), next: REFUSAL_WORDS[code].next, fill: async () => {
   fireEvent.change(await screen.findByLabelText('Bedrock region'), { target: { value: 'us-west-2' } });
   fireEvent.change(screen.getByLabelText('Models, one per line: name = model id'), { target: { value: 'claude = us.anthropic.claude-sonnet-4-5-v1:0' } });
   fireEvent.change(screen.getByLabelText('Bedrock role ARN'), { target: { value: 'arn:aws:iam::123456789012:role/rovara-web' } });
   fireEvent.click(screen.getByRole('button', { name: 'Test and save Bedrock' }));
  } })),
 ];
 it.each(cases)('$code: a card with a title, what happened, numbered steps, who can fix it, "Nothing was saved", its own next button and the small code', async ({ code, provider, reason, title, next, fill }) => {
  const f = page(body({ canConnectEndpoint: true }), refuse(reason, code === 'role_in_use' ? 409 : 400));
  await addOne(); await chooseProvider(provider); await fill();
  const card = await screen.findByTestId(`refusal-${code}`);
  expect(within(card).getByText(title)).toBeTruthy();
  expect(within(card).getAllByRole('listitem').length).toBeGreaterThanOrEqual(2);
  expect(card.textContent).toMatch(/Who can fix: /u);
  expect(within(card).getByText('Nothing was saved.')).toBeTruthy();
  expect(within(card).getByRole('button', { name: next })).toBeTruthy();
  expect(within(card).getByText(`code: ${code}`)).toBeTruthy();
  // No support line, no "contact": the owner left it off.
  expect(card.textContent).not.toMatch(/support|contact/iu);
  // The card is the one message: the server's sentence is not repeated under it, and the person's cursor is on it.
  expect(screen.queryByText('Fixture words, shown nowhere when a card is.')).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(card));
  expect(f.sent).toHaveLength(1);
  fireEvent.click(within(card).getByRole('button', { name: next }));
  await waitFor(() => expect(screen.queryByTestId(`refusal-${code}`)).toBeNull());
 });
 it('the five titles and next buttons are all different, and every reason word maps to one', () => {
  const codes = ['refused', 'too_open', 'aws_refused', 'aws_too_open', 'role_in_use'] as const;
  expect(new Set(codes.map(code => REFUSAL_WORDS[code].title('X'))).size).toBe(5);
  expect(new Set(codes.map(code => REFUSAL_WORDS[code].next)).size).toBe(5);
  expect(['key_refused', 'vertex_too_open', 'aws_refused', 'aws_too_open', 'role_in_use'].map(refusalCodeOf)).toEqual([...codes]);
  expect(refusalCodeOf('vertex_refused')).toBeUndefined(); expect(refusalCodeOf(undefined)).toBeUndefined();
 });
 it('a refusal with no known reason keeps Cloud\'s own sentence as a plain alert', async () => {
  page(body(), () => ({ status: 400, body: { error: { code: 'CONFIG_INVALID', message: 'Cloud says this plainly.' } } }));
  await addOne(); await chooseProvider('anthropic');
  fireEvent.change(await screen.findByLabelText('Paste the Anthropic key'), { target: { value: `sk-ant-${'Zq'.repeat(20)}` } }); fireEvent.click(screen.getByRole('button', { name: 'Connect key' }));
  expect((await screen.findByText('Cloud says this plainly.')).getAttribute('role')).toBe('alert');
  expect(screen.queryByTestId('refusal-refused')).toBeNull();
 });
});

describe('the last test of each provider, on its line in the project panel', () => {
 const withKey = (more: Record<string, unknown>) => body({ providers: { anthropic: { connected: true, updatedAt: NOW - 86_400_000 }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: false } }, ...more });
 it('says when it was tested and what the provider said, for a connected key', async () => {
  page(withKey({ tests: { anthropic: { at: NOW, result: 'accepted' } } }));
  const line = await screen.findByTestId('line-anthropic');
  expect(line.textContent).toMatch(/Connected, last changed .*\. Tested with Anthropic .*: accepted\./u);
 });
 it('says refused when the last test was refused (an earlier key is still saved)', async () => {
  page(withKey({ tests: { anthropic: { at: NOW, result: 'refused' } } }));
  expect((await screen.findByTestId('line-anthropic')).textContent).toMatch(/Tested with Anthropic .*: refused\./u);
 });
 it('says nothing about a test when none is recorded, and never invents one', async () => {
  page(withKey({}));
  const line = await screen.findByTestId('line-anthropic');
  expect(line.textContent).not.toMatch(/Tested/u);
  expect(screen.queryByText('Test results are not shown here.')).toBeNull();
 });
 it('a Bedrock role the gateway checked before the record existed counts as tested and accepted at that time', async () => {
  page(body({ bedrock: { connected: true, region: 'us-west-2', connectedAt: NOW - 1000, checkedAt: NOW, models: [] } }));
  expect((await screen.findByTestId('line-bedrock')).textContent).toMatch(/Role connected in us-west-2 since .*\. Tested with AWS Bedrock .*: accepted\./u);
 });
 it('lists every provider that is not connected under one line with Add one', async () => {
  page(withKey({}));
  expect((await screen.findByText(/^Not connected: AWS Bedrock, OpenAI, OpenRouter, Google AI Studio, Google Vertex AI, Another OpenAI-compatible address/u)).textContent).toContain('Add one');
 });
 it('a refused provider shows its refusal time and says to replace it', async () => {
  page(withKey({ providers: { anthropic: { connected: true, refusedAt: NOW }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: false } } }));
  expect((await screen.findByTestId('line-anthropic')).textContent).toMatch(/Anthropic refused it .*: replace it\./u);
  expect((await screen.findByTestId('summary-web')).textContent).toBe('Needs attention: Anthropic refused the connection');
  expect(screen.getByRole('button', { name: 'Fix: web' })).toBeTruthy();
 });
});

describe('the spending limit and the approved spend, in words', () => {
 it('uses the project\'s own numbers and never says "per stage"', async () => {
  page(body({ evalBudget: { calls: 250, costMicros: 7_500_000 } }));
  const card = await screen.findByRole('region', { name: 'Spending limit for AI checks' });
  expect(within(card).getByTestId('spending-words').textContent).toContain("Rovara allows up to 250 AI calls and $7.50 each time your app's AI tests run.");
  expect(card.textContent).not.toMatch(/per stage|stage/iu);
  expect(spendingWords({ calls: 400, costMicros: 4_000_000 })).toBe("Rovara allows up to 400 AI calls and $4.00 each time your app's AI tests run.");
 });
 it('opens the inputs only on Change and sends the same body as before', async () => {
  const f = page(body(), r => ({ status: 200, body: { ...body(), revision: 4, evalBudget: { calls: 12, costMicros: 2_000_000 } , secret: String(r.method) } }), '/app/admin/product-ai?project=web&manage=1');
  const card = await screen.findByRole('region', { name: 'Spending limit for AI checks' });
  expect(within(card).queryByLabelText('AI calls')).toBeNull();
  fireEvent.click(within(card).getByRole('button', { name: 'Change' }));
  fireEvent.change(within(card).getByLabelText('AI calls'), { target: { value: '12' } }); fireEvent.change(within(card).getByLabelText('Spend (USD)'), { target: { value: '2' } });
  fireEvent.click(within(card).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(f.sent).toHaveLength(1));
  expect(f.sent[0]).toMatchObject({ method: 'PUT', path: '/v1/app/projects/web/product-ai/eval-budget', body: { calls: 12, costMicros: 2_000_000, expectedRevision: 3 } });
 });
 it('says a bad number plainly and does not send it', async () => {
  const f = page(body(), () => ({ status: 200, body: body() }), '/app/admin/product-ai?project=web&manage=1');
  const card = await screen.findByRole('region', { name: 'Spending limit for AI checks' });
  fireEvent.click(within(card).getByRole('button', { name: 'Change' }));
  fireEvent.change(within(card).getByLabelText('AI calls'), { target: { value: '0' } });
  expect(within(card).getByText('A whole number, 1 or more.')).toBeTruthy();
  expect(within(card).getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true);
  expect(f.sent).toHaveLength(0);
 });
 it('the approved-spend line says none, current, stale and withdrawn in their own words; the form is one press away from a project page, open from a check\'s link', async () => {
  expect(approvalWords(undefined)).toMatch(/^None approved\./u);
  const approval = { selection: 's', inputsDigest: 'd'.repeat(64), maxCalls: 5, maxCostMicros: 1_000_000, approvedAt: NOW, approvedByYou: true };
  expect(approvalWords({ ...approval, state: 'current' })).toMatch(/^Approved .*, up to 5 calls and \$1\.00\. An approval counts for 15 minutes/u);
  expect(approvalWords({ ...approval, state: 'stale' })).toMatch(/more than 15 minutes old/u);
  expect(approvalWords({ ...approval, state: 'withdrawn' })).toMatch(/withdrawn/u);
  page(body(), undefined, '/app/admin/product-ai?project=web&manage=1');
  const card = await screen.findByRole('region', { name: 'Spending limit for AI checks' });
  expect(within(card).queryByLabelText('Question selection')).toBeNull();
  fireEvent.click(within(card).getByRole('button', { name: 'Approve a run' }));
  expect(await within(card).findByLabelText('Question selection')).toBeTruthy();
 });
});

describe('all seven providers, per project', () => {
 it('reads each provider\'s status from one project read, and keeps an unserved Google status unread', () => {
  const data = readProductAi({ project: 'web', revision: 1, key: { connected: true }, vertex: { connected: false, refusedAt: 5 }, bedrock: { connected: true }, providers: { anthropic: { connected: true }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: true } } });
  const states = providerStates(data);
  expect(Object.fromEntries(Object.entries(states).map(([id, s]) => [id, s.connected]))).toEqual({ bedrock: true, anthropic: true, openai: false, openrouter: false, gemini: true, vertex: false, endpoint: true });
  expect(states.vertex.refusedAt).toBe(5);
  expect(providerStates(data, { gemini: true, vertex: true }).gemini.connected).toBeNull();
 });
 it('the row\'s seven cells say connected, refused or not connected in words', async () => {
  page(body({ bedrock: { connected: true, models: [] }, vertex: { connected: false, refusedAt: NOW } }), undefined, '/app/admin/product-ai');
  const row = await screen.findByTestId('row-web');
  expect(within(row).getAllByRole('cell').slice(1, 8).map(cell => cell.textContent)).toEqual(['connected', 'not connected', 'not connected', 'not connected', 'not connected', 'refused', 'not connected']);
 });
 it('has no company-key fallback line anywhere on the page', async () => {
  page(body(), undefined, '/app/admin/product-ai');
  await screen.findByTestId('row-web');
  expect(document.body.textContent).not.toMatch(/fall(s)? back|fallback|borrow|company key/iu);
 });
});

describe('on a phone', () => {
 const width = window.innerWidth;
 afterEach(() => { window.innerWidth = width; });
 it('each project is a card with a button, and all seven providers open inside it', async () => {
  window.innerWidth = 390;
  page({ ...product }, undefined, '/app/admin/product-ai');
  const card = await screen.findByTestId('row-web');
  expect(screen.queryByRole('table', { name: 'Projects' })).toBeNull();
  expect(within(card).getByRole('button', { name: 'Manage: web' })).toBeTruthy();
  fireEvent.click(within(card).getByRole('button', { name: 'Show all 7 providers' }));
  expect(within(card).getByText('Google Vertex AI')).toBeTruthy();
  expect(within(card).getByText('Another OpenAI-compatible address')).toBeTruthy();
 });
});

describe('the two ways in', () => {
 it('Your app\'s AI keys are their own Integrations page, beside Connections', () => {
  // One-plan C.9: the keys your app needs are their own page under Integrations, beside Connections, and members do not see it.
  const own = ADMIN_SECTIONS.find(section => section.id === 'integrations')!;
  expect(own.tabs.map(tab => [tab.id, tab.to])).toContainEqual(['product-ai', '/app/admin/product-ai']);
  expect(ADMIN_SECTIONS.flatMap(section => section.tabs).filter(tab => tab.to === '/app/admin/product-ai')).toHaveLength(1);
  expect(visibleAdminSections('admin').flatMap(section => section.tabs).some(tab => tab.id === 'product-ai')).toBe(true);
  expect(visibleAdminSections('member').flatMap(section => section.tabs).some(tab => tab.id === 'product-ai')).toBe(false);
 });
 const card = (read: unknown, companyAdmin: boolean, status = 200) => {
  const host = fixtureHost(async () => ({ status, body: read }));
  return render(h(AppHostProvider, { host, children: h(QueryClientProvider, { client: createQueryClient() }, h(ThemeProvider, { host, children: h(MemoryRouter, null, h(MantineAppearance, null, h(AiForAppCard, { project: 'web', companyAdmin }))) })) }));
 };
 it('a card on the project\'s Settings tab says what is connected and when it was last tested, and links to Manage providers', async () => {
  card({ ...body({ providers: { anthropic: { connected: true }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: false } }, bedrock: { connected: true, models: [], checkedAt: NOW } }) }, true);
  const region = await screen.findByRole('region', { name: 'AI your app uses (for testing)' });
  expect(within(region).getByTestId('ai-for-app-line').textContent).toMatch(/^2 connected: AWS Bedrock, Anthropic\. Last tested /u);
  expect(within(region).getByRole('link', { name: 'Manage providers' }).getAttribute('href')).toBe('/app/admin/product-ai?project=web&manage=1');
 });
 it('says needs attention for a refused provider, and no provider yet', async () => {
  card(body({ vertex: { connected: false, refusedAt: NOW } }), true);
  expect((await screen.findByRole('status')).textContent).toBe('Needs attention: Google Vertex AI refused the connection.');
 });
 it('a person who is not a company admin sees the status but no link to a page they cannot open', async () => {
  card(body(), false);
  const region = await screen.findByRole('region', { name: 'AI your app uses (for testing)' });
  expect(within(region).queryByRole('link')).toBeNull();
  expect(region.textContent).toContain('A company admin manages the providers.');
  expect(region.textContent).toContain('No AI provider is connected yet.');
 });
 it('draws nothing when the read is not there (an older Cloud, or no permission)', async () => {
  const view = card({ error: { code: 'NOT_FOUND', message: 'no' } }, true, 404);
  await new Promise(resolve => setTimeout(resolve, 50));
  expect(view.container.querySelector('section')).toBeNull();
 });
});
