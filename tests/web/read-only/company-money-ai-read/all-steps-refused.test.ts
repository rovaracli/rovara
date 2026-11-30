// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { mount } from './harness.js';
import { models, reply, scope, sources } from './fixtures.js';
import { readAgentModels } from '../../../../packages/ui/src/api/agent-models.js';
import { modelSourcesSnapshot } from '../../../../packages/ui/src/screens/admin/models/source-order.js';
import type { ApiRequest } from '../../../../packages/ui/src/host.js';
beforeEach(() => localStorage.clear());
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const openAi = modelSourcesSnapshot.parse({ ...sources, order: ['openai_key'], sources: [{ source: 'openai_key', available: true, connected: true, inOrder: true }] });
const nothingRuns = readAgentModels({ revision: 3, canChange: true, offered: ['gpt-5'], steps: [{ stage: 'build', setting: null, effective: null, refused: true }, { stage: 'plan', setting: null, effective: null, refused: true }] });
const transport = (served: typeof models, order: typeof sources) => async (r: ApiRequest) => r.path === '/v1/app/me' ? { status: 200, body: identity } : r.path === '/v1/app/org/agent-models' ? { status: 200, body: served } : r.path === '/v1/app/org/model-sources' ? { status: 200, body: order } : reply(r);

it('when no step can run, one alert says so above the table, beside Change a model', async () => {
 mount('/app/admin/ai-spending', transport(nothingRuns, openAi));
 const alert = await screen.findByText(/Your AI sources can't run/u);
 expect(alert.textContent).toBe("Your AI sources can't run the current models. Pick models they can run.");
 const section = alert.closest('section')!;
 expect(within(section).getByRole('button', { name: 'Change a model' })).toBeTruthy();
 expect(alert.compareDocumentPosition(within(section).getByRole('table', { name: 'Effective step models' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
it('says so too when only some steps are refused', async () => {
 mount('/app/admin/ai-spending', transport(models, openAi));
 expect((await screen.findByText(/Your AI sources can't run/u)).textContent).toBe("Your AI sources can't run the current models for some steps. Pick models they can run.");
});
it('says nothing extra while every step can run', async () => {
 const allRun = readAgentModels({ revision: 3, canChange: true, offered: ['gpt-5'], steps: [{ stage: 'build', setting: null, effective: { model: 'gpt-5', companyDefault: true }, refused: false }] });
 mount('/app/admin/ai-spending', transport(allRun, openAi));
 await screen.findByRole('table', { name: 'Effective step models' });
 expect(screen.queryByText(/can't run the current models/u)).toBeNull();
});

it("says which model Rovara is using when the default model is one the sources cannot run", async () => {
 const base = async (r: ApiRequest) => r.path === '/v1/app/org/engine-model' ? { status: 200, body: { model: 'gpt-5', source: 'install', defaultNotOffered: 'zai.glm-5', offered: ['gpt-5'], preselect: 'gpt-5', canChange: true } } : transport(models, openAi)(r);
 mount('/app/admin/ai-spending', base);
 expect((await screen.findByText(/Rovara is using/u)).textContent).toBe("Rovara is using gpt-5 because your sources can't run zai.glm-5.");
});
it("says nothing about a replaced default while the company's default is offered", async () => {
 mount('/app/admin/ai-spending', transport(models, openAi));
 await screen.findByRole('table', { name: 'Effective step models' });
 expect(screen.queryByText(/Rovara is using/u)).toBeNull();
});
