// @vitest-environment jsdom
// CLOUD-UX-1207 item 3: a background refresh of the company access check ("Checking your company access…") must not unmount an open "Connect company AI" dialog
// or clear what was typed in it. Sending waits for the check; nothing else does.
import { beforeEach, expect, it } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { mount } from './harness.js';
import { reply, scope } from './fixtures.js';
import type { ApiRequest } from '../../../../packages/ui/src/host.js';
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const ROLE = 'arn:aws:iam::123456789012:role/RovaraBedrockInvoke-fixture';
const HAIKU_ID = 'eu.anthropic.claude-haiku-4-5-v1:0';
const emptyBedrock = { revision: 0, canChange: true, connection: null, removedUntil: null, usage: 'AWS bills your account.' };
const presets = { 'claude-haiku-4-5': HAIKU_ID };
beforeEach(() => localStorage.clear());
const page = () => {
 const f = mount('/app/admin/ai-spending', async (r: ApiRequest) => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path === '/v1/app/org/bedrock' && r.method === 'GET') return { status: 200, body: emptyBedrock };
  if (r.path.startsWith('/v1/app/org/bedrock/setup/')) return { status: 200, body: { companyId: scope.orgId, region: 'eu-west-1', externalId: 'rvb-' + 'a'.repeat(40), brokerRoleArn: 'arn:aws:iam::123456789012:role/broker', templateUrl: 'https://docs.example/template.json', presets } };
  return reply(r);
 });
 return f;
};
it('keeps the open dialog, its fields and its choices through a background access check, and only sending waits', async () => {
 const f = page();
 fireEvent.click(await screen.findByRole('button', { name: 'Connect company AI' }));
 const dialog = await screen.findByRole('dialog');
 fireEvent.change(await within(dialog).findByLabelText('AI provider'), { target: { value: 'bedrock' } });
 const region = await within(dialog).findByLabelText<HTMLInputElement>('Bedrock region');
 fireEvent.change(region, { target: { value: 'eu-west-1' } });
 fireEvent.click(within(dialog).getByRole('button', { name: 'Load Bedrock models' }));
 const box = await within(dialog).findByLabelText('claude-haiku-4-5');
 fireEvent.click(box);
 const arn = within(dialog).getByLabelText<HTMLInputElement>('Bedrock role ARN');
 fireEvent.change(arn, { target: { value: ROLE } });
 const save = () => within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Check and save Bedrock' });
 expect(save().disabled).toBe(false);
 const requestsBefore = f.requests.length;

 // The refresh starts: the page behind says it is checking, the dialog stays exactly as it was (same elements, same values) and cannot send.
 act(() => { f.setScope({ ...scope, checking: true }); });
 await screen.findByText('Checking your company access…');
 expect(screen.getByRole('dialog')).toBe(dialog);
 expect(within(dialog).getByLabelText('Bedrock role ARN')).toBe(arn);
 expect(arn.value).toBe(ROLE);
 expect(within(dialog).getByLabelText<HTMLInputElement>('claude-haiku-4-5').checked).toBe(true);
 expect(within(dialog).getByLabelText<HTMLInputElement>('Bedrock region').value).toBe('eu-west-1');
 expect(save().disabled).toBe(true);
 fireEvent.click(save());
 expect(f.requests.slice(requestsBefore).filter(r => r.method !== 'GET')).toHaveLength(0);

 // The refresh ends: still the same dialog with the same typing, and sending is allowed again.
 act(() => { f.setScope({ ...scope, checking: false }); });
 await waitFor(() => expect(screen.queryByText('Checking your company access…')).toBeNull());
 expect(screen.getByRole('dialog')).toBe(dialog);
 expect(arn.isConnected).toBe(true);
 expect(arn.value).toBe(ROLE);
 expect(within(dialog).getByLabelText<HTMLInputElement>('claude-haiku-4-5').checked).toBe(true);
 expect(save().disabled).toBe(false);
});
it('a refresh that finds the person is no longer an owner or admin still takes the page away', async () => {
 const f = page();
 await screen.findByRole('button', { name: 'Connect company AI' });
 act(() => { f.setScope({ ...scope, checking: true }); });
 await screen.findByText('Checking your company access…');
 act(() => { f.setScope({ ...scope, role: 'member', checking: false }); });
 await screen.findByText('Read only');
 expect(screen.queryByRole('button', { name: 'Connect company AI' })).toBeNull();
});
it('a key typed into the open dialog is not sent while the access check runs, and is sent once it ends', async () => {
 let connected = false;
 const learning = () => ({ revision: connected ? 1 : 0, accounts: { anthropic: { connected: false }, openai: { connected }, gemini: { connected: false } }, removed: [], pausedNow: [], pauseReasons: [] });
 const f = mount('/app/admin/ai-spending', async (r: ApiRequest) => {
  const path = r.path.split('?')[0];
  if (path === '/v1/app/me') return { status: 200, body: identity };
  if (path === '/v1/app/org/learning-ai/key') { connected = true; return { status: 200, body: learning() }; }
  if (path === '/v1/app/org/learning-ai') return { status: 200, body: learning() };
  return reply(r);
 });
 fireEvent.click(await screen.findByRole('button', { name: 'Connect company AI' }));
 const dialog = await screen.findByRole('dialog');
 fireEvent.change(await within(dialog).findByLabelText('AI provider'), { target: { value: 'openai' } });
 const input = await within(dialog).findByLabelText('Paste the OpenAI key');
 fireEvent.change(input, { target: { value: 'sk-fixture-openai-key' } });
 act(() => { f.setScope({ ...scope, checking: true }); });
 await screen.findByText('Checking your company access…');
 const before = f.requests.length;
 fireEvent.submit(input.closest('form')!);
 await within(dialog).findByText(/Rovara is checking your company access/u);
 expect(f.requests.slice(before).filter(r => r.method !== 'GET')).toHaveLength(0);
 act(() => { f.setScope({ ...scope, checking: false }); });
 await waitFor(() => expect(screen.queryByText('Checking your company access…')).toBeNull());
 // The form clears what was typed after a send attempt, so the key is typed again.
 const again = await within(dialog).findByLabelText('Paste the OpenAI key');
 fireEvent.change(again, { target: { value: 'sk-fixture-openai-key' } });
 fireEvent.submit(again.closest('form')!);
 await waitFor(() => expect(f.requests.some(r => r.method === 'PUT' && r.path === '/v1/app/org/learning-ai/key')).toBe(true));
});
