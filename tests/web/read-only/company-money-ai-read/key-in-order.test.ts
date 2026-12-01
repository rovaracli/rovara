// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { mount } from './harness.js';
import { reply, scope, sources } from './fixtures.js';
import { modelSourcesSnapshot } from '../../../../packages/ui/src/screens/admin/models/source-order.js';
import type { ApiRequest } from '../../../../packages/ui/src/host.js';
beforeEach(() => localStorage.clear());
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
/** A company whose source order is `order`; the OpenAI key is connected by the test's PUT. */
function company(order: string[]) {
 let connected = false;
 const learning = () => ({ revision: connected ? 1 : 0, accounts: { anthropic: { connected: false }, openai: { connected }, gemini: { connected: false } }, removed: [], pausedNow: [], pauseReasons: [] });
 return async (r: ApiRequest) => {
  const path = r.path.split('?')[0];
  if (path === '/v1/app/me') return { status: 200, body: identity };
  if (path === '/v1/app/org/learning-ai/key') { connected = true; return { status: 200, body: learning() }; }
  if (path === '/v1/app/org/learning-ai') return { status: 200, body: learning() };
  if (path === '/v1/app/org/model-sources') return { status: 200, body: modelSourcesSnapshot.parse({ ...sources, order, sources: order.map(source => ({ source, available: true, connected: true, inOrder: true })) }) };
  return reply(r);
 };
}
async function connectOpenAiKey() {
 fireEvent.click(await screen.findByRole('button', { name: 'Connect company AI' }));
 const dialog = await screen.findByRole('dialog');
 fireEvent.change(await within(dialog).findByLabelText('AI provider'), { target: { value: 'openai' } });
 const input = await within(dialog).findByLabelText('Paste the OpenAI key');
 fireEvent.change(input, { target: { value: 'sk-fixture-openai-key' } });
 fireEvent.submit(input.closest('form')!);
}
it('a connected key says it is in the source order, so tasks can use it', async () => {
 mount('/app/admin/ai-spending', company(['openai_key']));
 await connectOpenAiKey();
 expect((await screen.findByTestId('key-in-order', undefined, { timeout: 3000 })).textContent).toBe('This key is in the order, so tasks can use it.');
});
it('a connected key that is not in the order says so and where to change it', async () => {
 mount('/app/admin/ai-spending', company(['anthropic_key']));
 await connectOpenAiKey();
 expect((await screen.findByTestId('key-in-order', undefined, { timeout: 3000 })).textContent).toBe("This key is not in the order, so tasks won't use it. Use Change order to add it.");
});
