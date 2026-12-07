// @vitest-environment jsdom
// Batch 1205E: Code's newer reads send a friendly `displayName` next to model ids (the offered models and each step's model). The AI and spending page shows it when it is there and the id
// when it is not; the id stays in a tooltip and in small text. A name that is not one plain short line is ignored. Fixtures only.
import { afterEach, beforeEach, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { mount } from './harness.js';
import { policy, scope, sources } from './fixtures.js';
import { readAgentModels } from '../../../../packages/ui/src/api/agent-models.js';
import { forgetModelNames, friendlyModelName } from '../../../../packages/ui/src/api/model-names.js';
import type { ApiRequest } from '../../../../packages/ui/src/host.js';
beforeEach(() => { localStorage.clear(); forgetModelNames(); });
afterEach(() => { forgetModelNames(); });
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const steps = (displayName?: string) => [{ stage: 'build', setting: null, effective: { model: 'zai.glm-5', companyDefault: true, ...(displayName === undefined ? {} : { displayName }) }, refused: false }, { stage: 'plan', setting: 'gpt-5', effective: { model: 'gpt-5', companyDefault: false }, refused: false }];
const page = (extra: Record<string, unknown>, stepDisplayName?: string) => ({ revision: 3, canChange: true, offered: ['zai.glm-5', 'gpt-5'], steps: steps(stepDisplayName), ...extra });
const transport = (agentModels: unknown) => async (r: ApiRequest) => {
 const path = r.path.split('?')[0];
 if (path === '/v1/app/me') return { status: 200, body: identity };
 if (path === '/v1/app/org/agent-models') return { status: 200, body: agentModels };
 if (path === '/v1/app/org/model-sources') return { status: 200, body: sources };
 if (path === '/v1/app/org/model-policy') return { status: 200, body: policy };
 if (path === '/v1/app/org/agent-ai') return { status: 200, body: { version: 1, source: 'rovara', choices: [{ source: 'rovara', available: true }] } };
 if (path === '/v1/app/org/settings') return { status: 200, body: { version: 1, settings: { budgets: { companyMonthlyUsdMicros: 500000000 } } } };
 return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'not served' } } };
};

it('the readers keep a friendly name next to an id, drop one that is not a plain short line, and read an older Code without any', () => {
 const read = readAgentModels(page({ displayNames: { 'zai.glm-5': 'GLM 5', 'gpt-5': 'GPT-5' } }, 'GLM 5 (in use)'));
 expect(read.displayNames).toEqual({ 'zai.glm-5': 'GLM 5 (in use)', 'gpt-5': 'GPT-5' });
 expect(read.steps[0]?.effective?.displayName).toBe('GLM 5 (in use)');
 expect(friendlyModelName('gpt-5')).toBe('GPT-5');
 forgetModelNames();
 const bad = readAgentModels(page({ displayNames: { 'zai.glm-5': 'x'.repeat(101), 'gpt-5': 'line\nbreak' } }, 'bell\u0007'));
 expect(bad.displayNames).toBeUndefined();
 expect(bad.steps[0]?.effective).toEqual({ model: 'zai.glm-5', companyDefault: true });
 expect(friendlyModelName('gpt-5')).toBeUndefined();
 expect(readAgentModels(page({})).displayNames).toBeUndefined();
});
it('the AI and spending page shows the friendly names in the models table, with the id in a tooltip and in small text', async () => {
 mount('/app/admin/ai-spending', transport(page({ displayNames: { 'zai.glm-5': 'GLM 5', 'gpt-5': 'GPT-5' } }, 'GLM 5')));
 const table = await screen.findByRole('table', { name: 'Models offered to the company' });
 const glm = within(table).getAllByRole('row').find(row => row.textContent?.includes('GLM 5'))!;
 expect(glm.querySelector('[title="zai.glm-5"]')).not.toBeNull();
 expect(glm.querySelector('small.g2-model-id')?.textContent?.trim()).toBe('zai.glm-5');
 expect(table.textContent).toContain('GPT-5');
 expect(table.textContent).not.toMatch(/Claude|undefined/u);
});
it('falls back to the id (as before) for a model that has no friendly name, and a Claude id keeps its plain-English name', async () => {
 mount('/app/admin/ai-spending', transport({ ...page({}), offered: ['zai.glm-5', 'claude-sonnet-4-5'] }));
 const table = await screen.findByRole('table', { name: 'Models offered to the company' });
 const glm = within(table).getAllByRole('row').find(row => row.textContent?.includes('zai.glm-5'))!;
 expect(glm.querySelector('small.g2-model-id')).toBeNull();
 const claude = within(table).getAllByRole('row').find(row => row.textContent?.includes('Claude Sonnet 4.5'))!;
 expect(claude.querySelector('small.g2-model-id')?.textContent?.trim()).toBe('claude-sonnet-4-5');
});
