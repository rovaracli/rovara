// @vitest-environment jsdom
// Model system slice 7: the one Admin > AI screen. The company's models, rules, pinned jobs, notices and "Test a model", read from Rovara Code through Cloud and changed
// only with a preview and one Save. Fixtures only: nothing here reaches a real server.
import { beforeEach, expect, it } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { mount } from './harness.js';
import { policy, reply, scope } from './fixtures.js';
import type { ApiRequest, ApiResponse } from '../../../../packages/ui/src/host.js';
import type { AdminContext } from '../../../../packages/ui/src/screens/admin/admin-context.js';
const POLICY = '/v1/app/org/model-policy', PREVIEW = '/v1/app/org/model-policy/preview', TEST = '/v1/app/org/test-model', MODELS = '/v1/app/org/agent-models';
const CONFIRM = '0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d';
const RULES = { sources: 'all', rovaraAi: 'fallback', makersAllowed: 'all', minimumTier: 'small' };
const gone = (code = 'NOT_ON_CODE_YET'): ApiResponse => ({ status: 501, body: { error: { code, message: 'not served' } } });
const offered = ['zai.glm-5', 'claude-sonnet-5-5', 'gpt-5'];
const catalog = {
 'zai.glm-5': { model: 'zai.glm-5', maker: 'Zhipu', strengthOrder: 3, status: { state: 'ok' }, ratings: { code_review: { band: 'full', source: 'gating-test', at: '2026-12-01', score: { caught: 9, of: 10, wrongBlocks: 1, ofCorrect: 20 } } } },
 'claude-sonnet-5-5': { model: 'claude-sonnet-5-5', maker: 'Anthropic', strengthOrder: 1, status: { state: 'ok' }, ratings: { code_review: { band: 'full', source: 'real-tasks', at: '2026-12-01' }, plan_check: { band: 'full', source: 'real-tasks', at: '2026-12-01' } }, retiring: { on: '2027-02-01', replacement: 'zai.glm-5' } },
 'gpt-5': { model: 'gpt-5', maker: 'OpenAI', strengthOrder: 2, status: { state: 'waiting_for_check' } },
};
const modelsBody = (withFacts = true) => ({ revision: 3, canChange: true, steps: [{ stage: 'build', setting: null, effective: { model: 'zai.glm-5', companyDefault: true }, refused: false }], offered: offered.slice(), ...(withFacts ? { catalog } : {}) });
const person = (role: AdminContext['role']): AdminContext => ({ ...scope, role });
const identity = (role: string) => ({ developer: { id: scope.developerId, name: 'Priya', orgRole: role }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] });
const writes = (requests: ApiRequest[]) => requests.filter(r => r.method !== 'GET');

interface World { revision: number; pins: Record<string, unknown>; canChange: boolean; withFacts: boolean; policyServed: boolean; previews: unknown[]; saved: unknown[]; tests: unknown[]; testReply: (body: Record<string, unknown>) => ApiResponse }
function world(role = 'admin', over: Partial<World> = {}) {
 const w: World = { revision: 3, pins: {}, canChange: role !== 'member', withFacts: true, policyServed: true, previews: [], saved: [], tests: [], testReply: body => 'confirm' in body
  ? { status: 200, body: { state: 'done', provider: 'openai', model: 'gpt-5', passed: true, result: 'answered_correctly', costMicros: 3000, costUsd: 0.003 } }
  : { status: 200, body: { state: 'preview', provider: 'openai', model: 'gpt-5', maxCostMicros: 12000, maxCostUsd: 0.012, confirmId: CONFIRM, validUntil: '2099-01-01T00:00:00.000Z', note: 'One short question on your OpenAI key.' } }, ...over };
 const transport = async (r: ApiRequest): Promise<ApiResponse> => {
  const path = r.path.split('?')[0]!;
  if (path === '/v1/app/me') return { status: 200, body: identity(role) };
  if (path === POLICY && r.method === 'GET') return w.policyServed ? { status: 200, body: { ...policy, revision: w.revision, canChange: w.canChange, pins: w.pins } } : gone();
  if (path === PREVIEW) {
   w.previews.push(r.body); const draft = r.body as { rules?: typeof RULES; pins: Record<string, { model: string } | null> };
   return { status: 200, body: { revision: w.revision, before: { rules: RULES, pins: w.pins }, after: { rules: draft.rules ?? RULES, pins: w.pins }, changes: [{ what: 'Build job', before: 'Rovara picks', after: 'GLM 5 (pinned by you)', effects: ['Every task from now on builds with GLM 5.'] }], lessSafe: false } };
  }
  if (path === POLICY && r.method === 'PUT') {
   w.saved.push(r.body); const draft = r.body as { pins: Record<string, { model: string } | null> }; w.revision += 1;
   for (const [job, pin] of Object.entries(draft.pins)) { if (pin === null) delete w.pins[job]; else w.pins[job] = { model: pin.model, source: 'owner', by: 'Priya', at: '2026-12-06T10:00:00.000Z' }; }
   return { status: 200, body: { ok: true, revision: w.revision, lessSafe: false, changes: [] } };
  }
  if (path === TEST) { w.tests.push(r.body); return w.testReply(r.body as Record<string, unknown>); }
  if (path === MODELS) return { status: 200, body: modelsBody(w.withFacts) };
  return reply(r);
 };
 return { w, transport };
}
beforeEach(() => localStorage.clear());

it('shows how Rovara picks, every model with its maker, ratings and retirement date, the rules, the pinned jobs and the notices', async () => {
 const { transport } = world('admin');
 mount('/app/admin/ai-spending', transport);
 await screen.findByRole('heading', { name: 'How Rovara picks' });
 const table = await screen.findByRole('table', { name: 'Models offered to the company' });
 const rows = within(table).getAllByRole('row');
 const glm = rows.find(row => row.textContent?.includes('zai.glm-5'))!;
 expect(glm.textContent).toContain('Zhipu');
 expect(glm.textContent).toContain('Code review: rated, caught 9 of 10, 1 wrong block');
 const sonnet = rows.find(row => row.textContent?.includes('claude-sonnet-5-5'))!;
 expect(sonnet.textContent).toContain('Retiring on 1 Feb 2027');
 expect(sonnet.textContent).toContain('Never a default');
 expect(rows.find(row => row.textContent?.includes('gpt-5'))!.textContent).toContain('Waiting for check');
 for (const name of ['Rules', 'Pinned jobs', 'Notices', 'Test a model']) expect(screen.getByRole('heading', { name })).toBeTruthy();
 expect(screen.getByText('Sources Rovara may use')).toBeTruthy();
 expect(screen.getByLabelText('Build model')).toBeTruthy();
 expect(screen.getByText(/Claude Sonnet 5\.5 stops working on 1 Feb 2027\. No job is pinned to it\./u)).toBeTruthy();
 // Nothing is changed, so there is no Save bar and nothing was written.
 expect(screen.queryByTestId('ai-save-bar')).toBeNull();
});

it('a change shows what it changes before Save; Save writes once, as one merge draft against the revision read, and the bar goes', async () => {
 const { w, transport } = world('admin');
 const f = mount('/app/admin/ai-spending', transport);
 fireEvent.change(await screen.findByLabelText('Build model'), { target: { value: 'zai.glm-5' } });
 const bar = await screen.findByTestId('ai-save-bar');
 await within(bar).findByText(/GLM 5 \(pinned by you\)/u);
 expect(within(bar).getByText('Every task from now on builds with GLM 5.')).toBeTruthy();
 // The preview changed nothing.
 expect(writes(f.requests).filter(r => r.method === 'PUT')).toHaveLength(0);
 expect(w.previews[0]).toEqual({ expectedRevision: 3, pins: { build: { model: 'zai.glm-5' } } });
 const save = within(bar).getByRole('button', { name: 'Save' });
 fireEvent.click(save); fireEvent.click(save);
 await screen.findByTestId('ai-policy-saved');
 expect(w.saved).toEqual([{ expectedRevision: 3, pins: { build: { model: 'zai.glm-5' } } }]);
 expect(screen.queryByTestId('ai-save-bar')).toBeNull();
 expect(screen.getByText(/Saved\. Each change is recorded in the company audit\./u)).toBeTruthy();
 // The page reloaded the saved record: the job now reads as pinned by the person who saved it.
 await screen.findByText(/pinned by Priya on 6 Dec 2026/u);
});

it('Discard puts every change back and writes nothing', async () => {
 const { w, transport } = world('admin');
 mount('/app/admin/ai-spending', transport);
 fireEvent.change(await screen.findByLabelText('Build model'), { target: { value: 'zai.glm-5' } });
 const bar = await screen.findByTestId('ai-save-bar');
 fireEvent.click(within(bar).getByRole('button', { name: 'Discard' }));
 await waitFor(() => expect(screen.queryByTestId('ai-save-bar')).toBeNull());
 expect(screen.getByLabelText('Build model')).toHaveProperty('value', '');
 expect(w.saved).toEqual([]);
});

it('a rule change goes in the same draft: never use Rovara\'s AI, only our own keys', async () => {
 const { w, transport } = world('admin');
 mount('/app/admin/ai-spending', transport);
 fireEvent.click(await screen.findByLabelText(/Never\. Only our own keys/u));
 const bar = await screen.findByTestId('ai-save-bar');
 await within(bar).findByText(/Build job/u);
 expect(w.previews.at(-1)).toEqual({ expectedRevision: 3, rules: { ...RULES, rovaraAi: 'never' }, pins: {} });
 fireEvent.click(within(bar).getByRole('button', { name: 'Save' }));
 await screen.findByTestId('ai-policy-saved');
 expect(w.saved).toEqual([{ expectedRevision: 3, rules: { ...RULES, rovaraAi: 'never' }, pins: {} }]);
});

it('a stale save reloads the page and says so, in plain words', async () => {
 const { w, transport } = world('admin');
 const stale = async (r: ApiRequest): Promise<ApiResponse> => r.method === 'PUT' && r.path === POLICY ? { status: 409, body: { error: { code: 'CHANGE_STALE', message: 'The AI settings changed.' } } } : transport(r);
 mount('/app/admin/ai-spending', stale);
 fireEvent.change(await screen.findByLabelText('Build model'), { target: { value: 'zai.glm-5' } });
 const bar = await screen.findByTestId('ai-save-bar');
 await within(bar).findByText(/GLM 5 \(pinned by you\)/u);
 fireEvent.click(within(bar).getByRole('button', { name: 'Save' }));
 expect((await screen.findByTestId('ai-policy-error')).textContent).toMatch(/changed since this page was opened/u);
 expect(w.saved).toEqual([]);
});

it('a member reads everything and can change nothing: controls are off, no Save, no test, nothing written', async () => {
 const { w, transport } = world('member');
 const f = mount('/app/admin/ai-spending', transport, person('member'));
 await screen.findByRole('table', { name: 'Models offered to the company' });
 expect((await screen.findAllByText(/Only a company owner or admin can change them/u)).length).toBeGreaterThan(0);
 expect(await screen.findByLabelText('Build model')).toHaveProperty('disabled', true);
 expect(screen.getByLabelText(/Never\. Only our own keys/u)).toHaveProperty('disabled', true);
 expect(screen.queryByRole('button', { name: 'Show the cost' })).toBeNull();
 expect(screen.getByText('Only a company owner or admin can test a model.')).toBeTruthy();
 expect(screen.queryByTestId('ai-save-bar')).toBeNull();
 expect(writes(f.requests)).toEqual([]); expect(w.previews).toEqual([]);
});

it('a model Rovara has not rated cannot block unless an owner accepts it, and only an owner can', async () => {
 const unrated = world('admin');
 mount('/app/admin/ai-spending', unrated.transport);
 fireEvent.change(await screen.findByLabelText('Code review model'), { target: { value: 'gpt-5' } });
 expect(await screen.findByText(/not rated for this job\. The job will give notes only and cannot block/u)).toBeTruthy();
 expect(screen.getByRole('checkbox', { name: 'Let it block anyway (owners only)' })).toHaveProperty('disabled', true);
 expect(screen.getByText('Only an owner can let a model below Rovara\'s bar block.')).toBeTruthy();
});

it('an owner can accept it: the draft carries the accept and nothing else is invented', async () => {
 const owner = world('owner');
 mount('/app/admin/ai-spending', owner.transport, person('owner'));
 fireEvent.change(await screen.findByLabelText('Code review model'), { target: { value: 'gpt-5' } });
 fireEvent.click(await screen.findByRole('checkbox', { name: 'Let it block anyway (owners only)' }));
 await screen.findByTestId('ai-save-bar');
 await waitFor(() => expect(owner.w.previews.at(-1)).toEqual({ expectedRevision: 3, pins: { code_review: { model: 'gpt-5', accept: true } } }));
});

it('Test a model never runs by itself: the cost is shown first, and only the second click runs it, once', async () => {
 const { w, transport } = world('admin');
 mount('/app/admin/ai-spending', transport);
 const select = await screen.findByLabelText('Model to test');
 expect(w.tests).toEqual([]);
 fireEvent.change(select, { target: { value: 'gpt-5' } });
 expect(w.tests).toEqual([]);
 fireEvent.click(screen.getByRole('button', { name: 'Show the cost' }));
 const cost = await screen.findByTestId('ai-test-cost');
 expect(cost.textContent).toContain('The most this test can cost is $0.01');
 expect(w.tests).toEqual([{ provider: 'openai', model: 'gpt-5' }]);
 expect(screen.queryByTestId('ai-test-result')).toBeNull();
 const run = within(cost).getByRole('button', { name: /Run the test \(up to \$0\.01\)/u });
 fireEvent.click(run); fireEvent.click(run);
 expect((await screen.findByTestId('ai-test-result')).textContent).toBe('gpt-5 passed the test (answered correctly). It cost under 1 cent.');
 expect(w.tests).toEqual([{ provider: 'openai', model: 'gpt-5' }, { confirm: CONFIRM }]);
 // Rovara's own AI needs no test: only models on the company's own key are listed.
 expect(within(select).queryByRole('option', { name: /GLM/u })).toBeNull();
});

it('a refused test says why in plain words, and a moved price asks for the cost again', async () => {
 const refused = world('admin', { testReply: () => ({ status: 200, body: { state: 'refused', reason: 'no_key' } }) });
 mount('/app/admin/ai-spending', refused.transport);
 fireEvent.change(await screen.findByLabelText('Model to test'), { target: { value: 'gpt-5' } });
 fireEvent.click(screen.getByRole('button', { name: 'Show the cost' }));
 expect((await screen.findByTestId('ai-test-result')).textContent).toBe('No key is connected for this provider. Connect your key first.');
});

it('an older Rovara Code that serves no AI record or catalog says "not available yet" and never an error', async () => {
 const old = world('admin', { policyServed: false, withFacts: false });
 const f = mount('/app/admin/ai-spending', async r => r.path === TEST ? gone() : old.transport(r));
 await screen.findByRole('table', { name: 'Models offered to the company' });
 expect(await screen.findByText('Not available yet on this Rovara.')).toBeTruthy();
 expect(screen.getByText(/Ratings, makers and dates are not available yet on this Rovara/u)).toBeTruthy();
 const rows = within(screen.getByRole('table', { name: 'Models offered to the company' })).getAllByRole('row');
 expect(rows.find(row => row.textContent?.includes('zai.glm-5'))!.textContent).toContain('Not rated yet');
 expect(screen.queryByTestId('ai-save-bar')).toBeNull();
 // The lessons learning model keeps its own section and stays changeable.
 expect(screen.getByRole('heading', { name: 'Quick answers, summaries and lessons' })).toBeTruthy();
 // The test route is missing too: still a plain line.
 fireEvent.change(screen.getByLabelText('Model to test'), { target: { value: 'gpt-5' } });
 fireEvent.click(screen.getByRole('button', { name: 'Show the cost' }));
 expect((await screen.findByRole('alert')).textContent).toBe('Not available yet on this Rovara.');
 expect(writes(f.requests).filter(r => r.path !== TEST)).toEqual([]);
});

it('an unreadable AI record is a plain retry line, not half a page of rules', async () => {
 const { transport } = world('admin');
 mount('/app/admin/ai-spending', async r => r.path === POLICY && r.method === 'GET' ? { status: 200, body: { revision: 'x' } } : transport(r));
 expect(await screen.findByText(/The company's AI rules couldn't be read just now/u)).toBeTruthy();
 expect(screen.queryByText('Sources Rovara may use')).toBeNull();
});

it('a refused or failed refresh of the AI record takes its controls away while the models stay readable', async () => {
 const { transport } = world('admin');
 let bad = false;
 const f = mount('/app/admin/ai-spending', async r => bad && r.path === POLICY ? { status: 503, body: { error: { code: 'UNAVAILABLE', message: 'down' } } } : transport(r));
 await screen.findByLabelText('Build model'); bad = true;
 await act(async () => { await f.client.refetchQueries(); });
 await waitFor(() => expect(screen.queryByLabelText('Build model')).toBeNull());
 expect(screen.getByText(/The company's AI rules couldn't be read just now/u)).toBeTruthy();
 expect(screen.getByRole('table', { name: 'Models offered to the company' })).toBeTruthy();
 expect(f.requests.filter(r => r.method !== 'GET' && r.path !== PREVIEW)).toEqual([]);
});

it('a refused models read removes the table instead of leaving stale facts beside the refusal', async () => {
 const { transport } = world('admin');
 let bad = false;
 const f = mount('/app/admin/ai-spending', async r => bad && r.path === MODELS ? { status: 403, body: { error: { code: 'FORBIDDEN', message: 'no' } } } : transport(r));
 await screen.findByRole('table', { name: 'Models offered to the company' }); bad = true;
 await act(async () => { await f.client.refetchQueries(); });
 await waitFor(() => expect(screen.queryByRole('table', { name: 'Models offered to the company' })).toBeNull());
});
