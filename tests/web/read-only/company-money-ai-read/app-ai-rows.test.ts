// @vitest-environment jsdom
// AI-STORES V3-5: "AI for this app" rows and editor on the live page: the project's other providers are listed and removable by name, and a company limit that is reached
// is said on the row and in the editor. Reads only (the page draws what Cloud answers).
import { beforeEach, expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { mount } from './harness.js';
import { product, reply, scope } from './fixtures.js';
import type { ApiRequest } from '../../../../packages/ui/src/host.js';
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
beforeEach(() => localStorage.clear());
const reached = "Your company's monthly AI limit ($100) is reached. Every project is paused until an admin raises it or the month ends.";
const withOthers = {
 ...product, key: { connected: false }, bedrock: { connected: true, region: 'us-west-2', models: [] },
 providers: { anthropic: { connected: true }, openai: { connected: false }, openrouter: { connected: true }, endpoint: { connected: true } }, canConnectEndpoint: true,
 projectLimit: { message: 'This project: $50 a month unless you change it.' }, companyLimit: { message: reached, reached: true },
};
function page(requests: ApiRequest[] = []) {
 return mount('/app/admin/product-ai', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path.includes('product-ai')) { if (r.method !== 'GET') requests.push(r); return { status: 200, body: withOthers }; }
  return reply(r);
 });
}
it('lists the project\'s other providers on its row and says a reached company limit there', async () => {
 page();
 expect((await screen.findByText('Also connected: AWS Bedrock, Anthropic, OpenRouter, OpenAI-compatible address')).tagName).toBe('SPAN');
 expect((await screen.findByTestId('row-company-limit')).textContent).toBe(reached);
});
it.each([
 ['OpenRouter', '/v1/app/projects/web/product-ai/key', { provider: 'openrouter' }],
 ['OpenAI-compatible address', '/v1/app/projects/web/product-ai/endpoint', {}],
 ['AWS Bedrock', '/v1/app/projects/web/product-ai/bedrock', {}],
] as const)('removes the project\'s %s by its own route and provider', async (name, path, body) => {
 const sent: ApiRequest[] = [];
 page(sent);
 fireEvent.click(await screen.findByRole('button', { name: `Remove ${name} from web` }));
 await waitFor(() => { expect(sent).toHaveLength(1); });
 expect(sent[0]).toMatchObject({ method: 'DELETE', path, body: { ...body, expectedRevision: 3 } });
});
it('the editor opens on a connected provider and says the project month and the reached company limit', async () => {
 page();
 fireEvent.click(await screen.findByRole('button', { name: 'Replace the key on web' }));
 expect((await screen.findByTestId('company-limit-reached')).textContent).toBe(reached);
 expect(screen.getByTestId('project-limit').textContent).toBe('This project: $50 a month unless you change it.');
 expect(await screen.findByLabelText('AI provider')).toHaveProperty('value', 'bedrock');
});

// The live page sends every write through the action host's fence, which accepts a change only when the answer shows it (a newer revision and that provider connected
// or removed). These prove the fence knows the project's other providers, not only Google AI Studio and Vertex.
it.each([
 ['anthropic', 'Anthropic', 'sk-ant-', 'Paste the Anthropic key', 'Connect key', '/key', { providers: { anthropic: { connected: true }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: false } } }],
 ['openrouter', 'OpenRouter', 'sk-or-v1-', 'Paste the OpenRouter key', 'Connect key', '/key', { providers: { anthropic: { connected: false }, openai: { connected: false }, openrouter: { connected: true }, endpoint: { connected: false } } }],
] as const)('connects a project\'s %s key from the editor: the fence observes it and the key is never echoed', async (provider, _name, prefix, label, button, suffix, saved) => {
 const sent: ApiRequest[] = [];
 let done = false;
 mount('/app/admin/product-ai?project=web', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path.includes('product-ai')) {
   if (r.method !== 'GET') { sent.push(r); done = true; }
   return { status: 200, body: { ...product, key: { connected: false }, revision: done ? 4 : 3, ...(done ? saved : {}) } };
  }
  return reply(r);
 });
 await screen.findByLabelText('AI provider');
 fireEvent.change(screen.getByLabelText('AI provider'), { target: { value: provider } });
 const secret = `${prefix}${'Zq'.repeat(20)}`;
 fireEvent.change(await screen.findByLabelText(label), { target: { value: secret } });
 fireEvent.click(screen.getByRole('button', { name: button }));
 await waitFor(() => { expect(sent).toHaveLength(1); });
 expect(sent[0]).toMatchObject({ method: 'PUT', path: `/v1/app/projects/web/product-ai${suffix}`, body: { provider, key: secret, expectedRevision: 3 } });
 expect((await screen.findByText('Key connected.')).getAttribute('role')).toBe('status');
 expect(document.body.innerHTML).not.toContain(secret);
});

it('connects the project\'s OpenAI-compatible address from the editor: the fence observes it', async () => {
 const sent: ApiRequest[] = [];
 let done = false;
 mount('/app/admin/product-ai?project=web', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path.includes('product-ai')) {
   if (r.method !== 'GET') { sent.push(r); done = true; }
   return { status: 200, body: { ...product, revision: done ? 4 : 3, canConnectEndpoint: true, providers: { anthropic: { connected: false }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: done } } } };
  }
  return reply(r);
 });
 fireEvent.change(await screen.findByLabelText('AI provider'), { target: { value: 'endpoint' } });
 fireEvent.change(await screen.findByLabelText('Address (https, port 443)'), { target: { value: 'https://litellm.example.com/v1' } });
 fireEvent.change(screen.getByLabelText('Key'), { target: { value: `llm-${'k'.repeat(20)}` } });
 fireEvent.change(screen.getByLabelText('Models, one per line'), { target: { value: 'our-coder = $3 / $15' } });
 fireEvent.click(screen.getByRole('button', { name: 'Connect address' }));
 await waitFor(() => { expect(sent).toHaveLength(1); });
 expect((await screen.findByText('Address connected.')).getAttribute('role')).toBe('status');
});

// The live page keeps a pending-action entry in the browser's storage so a press whose outcome is unknown is never replayed. That entry must never hold what is private: an address,
// a key, a role, a header (the address is sealed with the key and never shown).
import { storableBody } from '../../../../packages/ui/src/screens/company-money-ai-read/action-host.js';
it('keeps only what shows the press, never an address, key, role or header', () => {
 const body = { requestId: 'r', expectedRevision: 3, baseUrl: 'https://litellm.example.com/v1', key: 'k', apiKey: 'k', headers: { authorization: 'x' }, roleArn: 'arn:aws:iam::123456789012:role/x', region: 'us-west-2', models: [{ name: 'm', price: { inputMicrosPerMTok: 1, outputMicrosPerMTok: 1 } }], provider: 'anthropic', calls: 4, costMicros: 5, approval: { selection: 's', inputsDigest: 'd', maxCalls: 1, maxCostMicros: 1 } };
 expect(storableBody('/v1/app/projects/web/product-ai/endpoint', body)).toEqual({ requestId: 'r', expectedRevision: 3, provider: 'anthropic', calls: 4, costMicros: 5, approval: { selection: 's', inputsDigest: 'd', maxCalls: 1, maxCostMicros: 1 } });
 // Other actions keep their fields (a name, a state, a budget) and lose the private names wherever they sit.
 expect(storableBody('/v1/app/org/settings', { expectedVersion: 2, settings: { budgets: { learningMonthlyUsdMicros: 5, companyMonthlyUsdMicros: 9 }, hookUrl: 'https://x.example', nested: [{ apiToken: 't', fine: 1 }] } })).toEqual({ expectedVersion: 2, settings: { budgets: { learningMonthlyUsdMicros: 5, companyMonthlyUsdMicros: 9 }, nested: [{ fine: 1 }] } });
});

it.each([
 ['endpoint', () => { fireEvent.change(screen.getByLabelText('AI provider'), { target: { value: 'endpoint' } }); }],
 ['bedrock', () => { fireEvent.change(screen.getByLabelText('AI provider'), { target: { value: 'bedrock' } }); }],
] as const)('an unconfirmed %s save leaves nothing private in the browser\'s storage', async (which, pick) => {
 mount('/app/admin/product-ai?project=web', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path.includes('product-ai')) return r.method === 'GET' ? { status: 200, body: { ...product, canConnectEndpoint: true } } : { status: 503, body: {} };
  return reply(r);
 });
 await screen.findByLabelText('AI provider'); pick();
 const secret = `llm-${'k'.repeat(20)}`;
 if (which === 'endpoint') {
  fireEvent.change(await screen.findByLabelText('Address (https, port 443)'), { target: { value: 'https://litellm.example.com/v1' } });
  fireEvent.change(screen.getByLabelText('Key'), { target: { value: secret } });
  fireEvent.change(screen.getByLabelText('Models, one per line'), { target: { value: 'our-coder = $3 / $15' } });
  fireEvent.click(screen.getByRole('button', { name: 'Connect address' }));
 } else {
  fireEvent.change(await screen.findByLabelText('Bedrock region'), { target: { value: 'us-west-2' } });
  fireEvent.change(screen.getByLabelText('Models, one per line: name = model id'), { target: { value: 'claude = us.anthropic.claude-sonnet-4-5-v1:0' } });
  fireEvent.change(screen.getByLabelText('Bedrock role ARN'), { target: { value: 'arn:aws:iam::123456789012:role/rovara-web' } });
  fireEvent.click(screen.getByRole('button', { name: 'Test and save Bedrock' }));
 }
 await waitFor(() => { expect(Object.keys(localStorage).some(name => name.includes('product-ai'))).toBe(true); });
 const stored = JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(name => [name, localStorage.getItem(name)])));
 for (const forbidden of [secret, 'litellm.example.com', 'arn:aws:iam', 'our-coder', 'us.anthropic.claude']) expect(stored, forbidden).not.toContain(forbidden);
 expect(stored).toContain('expectedRevision');
});

// "Make the AWS setup command" only builds text (nothing is saved), so the live page's change fence must let it through: it is not a change to a shown read, and it needs no lock.
it('makes the project\'s AWS setup command on the live page: the POST is sent, the command shows, no stale-change refusal and no lock is left behind', async () => {
 const posts: ApiRequest[] = [];
 mount('/app/admin/product-ai?project=web', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.method === 'POST' && r.path === '/v1/app/projects/web/product-ai/bedrock/setup') { posts.push(r); return { status: 200, body: { command: 'aws cloudformation deploy --stack-name rovara-bedrock-web' } }; }
  if (r.path.includes('product-ai')) return { status: 200, body: product };
  return reply(r);
 });
 fireEvent.change(await screen.findByLabelText('AI provider'), { target: { value: 'bedrock' } });
 fireEvent.change(await screen.findByLabelText('Bedrock region'), { target: { value: 'us-west-2' } });
 fireEvent.change(screen.getByLabelText('Models, one per line: name = model id'), { target: { value: 'claude = us.anthropic.claude-sonnet-4-5-v1:0' } });
 fireEvent.click(screen.getByRole('button', { name: 'Make the AWS setup command' }));
 expect((await screen.findByText(/aws cloudformation deploy/u)).tagName).toBe('PRE');
 expect(posts).toHaveLength(1);
 expect(posts[0]!.body).toMatchObject({ region: 'us-west-2', models: { claude: 'us.anthropic.claude-sonnet-4-5-v1:0' }, allowGlobal: false });
 expect(screen.queryByText(/Load again before making a change/u)).toBeNull();
 expect(Object.keys(localStorage).filter(name => name.includes('product-ai'))).toEqual([]);
 // A refusal from Cloud is shown in Cloud's words (the command is generated for admins only).
});

// A key test Cloud could not do (it could not reach the provider, or the provider answered with an error) saved nothing: the live page says so in Cloud's words and keeps no lock,
// as the setup page does. Any other 503 is still an unknown outcome.
it.each([['provider_unreachable'], ['provider_error']] as const)('a %s answer on the live page shows Cloud\'s words and leaves no lock', async reason => {
 const words = reason === 'provider_unreachable' ? "Rovara couldn't reach Anthropic to test this key, so nothing was saved. This is a connection problem from Rovara to Anthropic, not a problem with your key. Try again in a moment." : 'Anthropic answered the key test with an error (HTTP 429), so nothing was saved. Try again in a moment.';
 const sent: ApiRequest[] = [];
 mount('/app/admin/product-ai?project=web', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path.includes('product-ai')) { if (r.method !== 'GET') { sent.push(r); return { status: 503, body: { error: { code: 'RUNTIME_UNAVAILABLE', message: words, reason } } }; } return { status: 200, body: { ...product, key: { connected: false } } }; }
  return reply(r);
 });
 fireEvent.change(await screen.findByLabelText('AI provider'), { target: { value: 'anthropic' } });
 fireEvent.change(await screen.findByLabelText('Paste the Anthropic key'), { target: { value: `sk-ant-${'Zq'.repeat(20)}` } });
 fireEvent.click(screen.getByRole('button', { name: 'Connect key' }));
 expect((await screen.findByText(words)).getAttribute('role')).toBe('alert');
 expect(screen.queryByText(/not confirmed/u)).toBeNull();
 expect(Object.keys(localStorage).filter(name => name.includes('product-ai'))).toEqual([]);
 fireEvent.change(screen.getByLabelText('Paste the Anthropic key'), { target: { value: `sk-ant-${'Yp'.repeat(20)}` } });
 fireEvent.click(screen.getByRole('button', { name: 'Connect key' }));
 await waitFor(() => { expect(sent).toHaveLength(2); });
});
