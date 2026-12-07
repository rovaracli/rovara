// @vitest-environment jsdom
// CLOUD-UX-1207 item 2: a throttled READ (a 429 on GET /org/bedrock, which never asks AWS) does not fail "Check and save Bedrock" with "Couldn't verify the current connection".
// One retry covers a burst; if it stays throttled the page says Rovara is busy and nothing was changed, and the form (and what was typed) stays. A real "Check again" refusal says it was checked too often, with the seconds left.
import { beforeEach, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { mount } from './harness.js';
import { reply, scope } from './fixtures.js';
import type { ApiRequest } from '../../../../packages/ui/src/host.js';
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const ROLE = 'arn:aws:iam::123456789012:role/RovaraBedrockInvoke-fixture';
const HAIKU_ID = 'eu.anthropic.claude-haiku-4-5-v1:0';
const emptyBedrock = { revision: 0, canChange: true, connection: null, removedUntil: null, usage: 'AWS bills your account.' };
const savedBedrock = (over: Record<string, unknown> = {}) => ({ revision: 1, canChange: true, removedUntil: null, usage: 'AWS bills your account.', connection: { connected: true, connectedAt: Date.now(), updatedAt: Date.now(), roleArn: ROLE, region: 'eu-west-1', allowGlobal: false, checkedAt: Date.now(), models: [{ name: 'claude-haiku-4-5', id: HAIKU_ID, state: 'ready' }], productModels: [], ...over } });
const busy = { status: 429, body: { error: { code: 'TOO_MANY_REQUESTS', message: 'Rovara is busy for a moment. Try again shortly.' } } };
beforeEach(() => localStorage.clear());
type Plan = { reads: (n: number) => 'ok' | 'busy'; check?: (n: number) => { status: number; body: unknown }; first?: unknown };
function page(plan: Plan) {
 let reads = 0, checks = 0;
 const f = mount('/app/admin/ai-spending', async (r: ApiRequest) => {
  if (r.path === '/v1/app/me') return { status: 200, body: identity };
  if (r.path === '/v1/app/org/bedrock' && r.method === 'GET') { reads += 1; return plan.reads(reads) === 'busy' ? busy : { status: 200, body: plan.first ?? emptyBedrock }; }
  if (r.path === '/v1/app/org/bedrock' && r.method === 'PUT') return { status: 200, body: savedBedrock() };
  if (r.path === '/v1/app/org/bedrock/check') { checks += 1; return plan.check!(checks); }
  if (r.path.startsWith('/v1/app/org/bedrock/setup/')) return { status: 200, body: { companyId: scope.orgId, region: 'eu-west-1', externalId: 'rvb-' + 'a'.repeat(40), brokerRoleArn: 'arn:aws:iam::123456789012:role/broker', templateUrl: 'https://docs.example/template.json', presets: { 'claude-haiku-4-5': HAIKU_ID } } };
  return reply(r);
 });
 return { ...f, reads: () => reads };
}
async function filledForm() {
 fireEvent.click(await screen.findByRole('button', { name: 'Connect company AI' }));
 const dialog = await screen.findByRole('dialog');
 fireEvent.change(await within(dialog).findByLabelText('AI provider'), { target: { value: 'bedrock' } });
 fireEvent.change(await within(dialog).findByLabelText('Bedrock region'), { target: { value: 'eu-west-1' } });
 fireEvent.click(within(dialog).getByRole('button', { name: 'Load Bedrock models' }));
 fireEvent.click(await within(dialog).findByLabelText('claude-haiku-4-5'));
 fireEvent.change(within(dialog).getByLabelText('Bedrock role ARN'), { target: { value: ROLE } });
 return dialog;
}
const writes = (requests: ApiRequest[]) => requests.filter(r => r.method !== 'GET');

it('a read that is throttled once on the way to Check and save is asked again, and the save goes through', async () => {
 // Read 1 is the page's own; read 2 is the re-read before the send, which the throttle refuses once.
 const f = page({ reads: n => n === 2 ? 'busy' : 'ok' });
 const dialog = await filledForm();
 fireEvent.click(within(dialog).getByRole('button', { name: 'Check and save Bedrock' }));
 await waitFor(() => expect(writes(f.requests).filter(r => r.method === 'PUT')).toHaveLength(1), { timeout: 5000 });
 expect(screen.queryByText("Couldn't verify the current connection. Check again.")).toBeNull();
 expect(f.reads()).toBeGreaterThanOrEqual(3);
}, 10_000);
it('a read that stays throttled says Rovara is busy and that nothing changed, sends nothing, and keeps the form and what was typed', async () => {
 const f = page({ reads: n => n >= 2 ? 'busy' : 'ok' });
 const dialog = await filledForm();
 fireEvent.click(within(dialog).getByRole('button', { name: 'Check and save Bedrock' }));
 expect(await within(dialog).findByText('Rovara is busy for a moment. Nothing was changed. Try again shortly.', undefined, { timeout: 5000 })).toBeTruthy();
 expect(writes(f.requests)).toHaveLength(0);
 expect(screen.queryByText("Couldn't verify the current connection. Check again.")).toBeNull();
 expect(within(dialog).getByLabelText<HTMLInputElement>('Bedrock role ARN').value).toBe(ROLE);
 expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Check and save Bedrock' }).disabled).toBe(false);
}, 10_000);
it('Check again refused for being checked too often says so and when it can run again; a busy answer to the same press says busy, not "too often"', async () => {
 const f = page({ reads: () => 'ok', first: savedBedrock({ checkedAt: Date.now() - 10_000 }), check: n => n === 1 ? { status: 429, body: { error: { code: 'RATE_LIMITED', message: 'Checked too often; wait a minute. You can check again in 20 seconds.', reason: 'check_too_often' } } } : busy });
 fireEvent.click(await screen.findByRole('button', { name: 'Connect company AI' }));
 const dialog = await screen.findByRole('dialog');
 fireEvent.change(await within(dialog).findByLabelText('AI provider'), { target: { value: 'bedrock' } });
 await within(dialog).findByText('claude-haiku-4-5: ready');
 fireEvent.click(within(dialog).getByRole('button', { name: 'Check Bedrock connection' }));
 const words = await within(dialog).findByText(/^Checked too often; wait a minute\. You can check again in \d+ seconds\.$/u);
 const left = Number(/in (\d+) seconds/u.exec(words.textContent ?? '')?.[1]);
 expect(left).toBeGreaterThan(10); expect(left).toBeLessThanOrEqual(20);
 await waitFor(() => expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Check Bedrock connection' }).disabled).toBe(false));
 fireEvent.click(within(dialog).getByRole('button', { name: 'Check Bedrock connection' }));
 await within(dialog).findByText('Rovara is busy for a moment. Nothing was changed. Try again shortly.');
 expect(f.requests.filter(r => r.path.endsWith('/check'))).toHaveLength(2);
}, 10_000);
