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
