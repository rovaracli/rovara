// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { mount } from './harness.js';
import { product, reply, scope } from './fixtures.js';
import type { ApiRequest } from '../../../../packages/ui/src/host.js';
import { chooseProvider } from "../../support/choose-provider.js";
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const marker = 'fixture-private-marker';
const writes = (requests: ApiRequest[]) => requests.filter(r => r.method !== 'GET');
beforeEach(() => localStorage.clear());
it.each(['connect', 'replace', 'remove', 'vertex-connect', 'vertex-remove', 'budget'] as const)('product %s calls the exact live handler once and never echoes a key', async action => {
 let saved = false;
 const initial = { ...product, key: { connected: action !== 'connect' }, vertex: { connected: action === 'vertex-remove' } };
 const f = mount('/app/admin/product-ai?project=web', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path.includes('product-ai')) {
   if (r.method !== 'GET') saved = true;
   return { status: 200, body: { ...initial, revision: saved ? 4 : 3, ...(saved ? { key: { connected: action !== 'remove' }, vertex: { connected: action === 'vertex-connect' }, evalBudget: { calls: 12, costMicros: 2000000 } } : {}), secret: marker } };
  }
  return reply(r);
 });
 let button: HTMLElement;
 const addOne = async () => { fireEvent.click(await screen.findByRole('button', { name: 'Add one' })); };
 if (action === 'connect' || action === 'replace') {
  if (action === 'connect') { await addOne(); await chooseProvider('gemini'); } else fireEvent.click(await screen.findByRole('button', { name: 'Replace Google AI Studio' }));
  fireEvent.change(await screen.findByLabelText(action === 'connect' ? 'Paste the AI Studio key' : 'Replace the key'), { target: { value: marker } });
  button = screen.getByRole('button', { name: action === 'connect' ? 'Connect key' : 'Replace key' });
 } // LAYOUT-COUPLED: Remove sits on the connected provider's line in the project's panel (the same send as before).
 else if (action === 'remove') button = await screen.findByRole('button', { name: 'Remove Google AI Studio' });
 else if (action === 'budget') {
  fireEvent.click(await screen.findByRole('button', { name: 'Change' }));
  fireEvent.change(await screen.findByLabelText('AI calls'), { target: { value: '12' } });
  fireEvent.change(screen.getByLabelText('Spend (USD)'), { target: { value: '2' } }); button = within(screen.getByRole('region', { name: 'Spending limit for AI checks' })).getByRole('button', { name: 'Save' });
 } else {
  if (action === 'vertex-remove') button = await screen.findByRole('button', { name: 'Remove Google Vertex AI' });
  else {
   await addOne(); await chooseProvider('vertex');
   fireEvent.change(screen.getByLabelText('Google Cloud project ID'), { target: { value: 'acme-evals' } });
   fireEvent.change(screen.getByLabelText('Workload identity provider'), { target: { value: '//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/rovara-pool/providers/rovara-aws' } });
   button = screen.getByRole('button', { name: 'Test and save' });
  }
 }
 fireEvent.click(button); fireEvent.click(button);
 await waitFor(() => expect(writes(f.requests)).toHaveLength(1));
 const sent = writes(f.requests)[0]!;
 expect(sent.path).toBe(`/v1/app/projects/web/product-ai/${action.startsWith('vertex') ? 'vertex' : action === 'budget' ? 'eval-budget' : 'key'}`);
 expect(sent.method).toBe(action === 'remove' || action === 'vertex-remove' ? 'DELETE' : 'PUT');
 const { requestId, ...body } = sent.body as Record<string, unknown>;
 expect(requestId).toMatch(/^[a-f0-9-]{36}$/u);
 expect(body).toEqual({ expectedRevision: 3, ...(action === 'connect' || action === 'replace' ? { key: marker } : action === 'budget' ? { calls: 12, costMicros: 2000000 } : action === 'vertex-connect' ? { projectId: 'acme-evals', location: 'us-central1', audience: '//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/rovara-pool/providers/rovara-aws', serviceAccount: null } : {}) });
 await waitFor(() => expect(document.body.innerHTML).not.toContain(marker));
 if (action === 'connect') expect((await screen.findByTestId('ai-announce')).textContent).toContain('Google AI Studio connected to web.');
 if (action === 'remove') await waitFor(() => expect(screen.getByTestId('summary-web').textContent).toBe('No provider yet'));
 expect(JSON.stringify(localStorage)).not.toContain(marker);
 expect(JSON.stringify(f.client.getQueryCache().getAll().map(q => q.state.data))).not.toContain(marker);
});
it('the learning model uses the live save once', async () => {
 let saved = false;
 const model = () => ({ model: saved ? 'other-model' : 'fixture-model', source: 'company', canChange: true, offered: ['fixture-model', 'other-model'], preselect: 'fixture-model' });
 const f = mount('/app/admin/ai-spending', async r => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.method !== 'GET') { saved = true; return { status: 200, body: model() }; }
  if (r.path.endsWith('/learning-model')) return { status: 200, body: model() };
  return reply(r);
 });
 // The lessons learning model has its own section on the same page; its own Save is labelled "Save learning model".
 fireEvent.change(await screen.findByLabelText('Learning model'), { target: { value: 'other-model' } });
 const button = screen.getByRole('button', { name: 'Save learning model' }); fireEvent.click(button); fireEvent.click(button);
 await waitFor(() => expect(writes(f.requests)).toHaveLength(1));
 expect(writes(f.requests)[0]).toMatchObject({ method: 'PUT', path: '/v1/app/org/learning-model', body: { model: 'other-model' } });
});
