// @vitest-environment jsdom
// Admin > Connections > AI and spending: while the models read is pending, the Models title makes no per-source claim. It used to say "Models offered through Rovara's AI" (Rovara is the source)
// and flip to "Models you can use" once the by-source groups arrived.
import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { mount } from './harness.js';
import { models, reply } from './fixtures.js';
const rovaraPays = { version: 0, source: null, effectiveSource: 'rovara', sourceIsDefault: true, choices: [{ source: 'rovara', available: true }] };
const GROUPS = [{ source: 'rovara', models: ['claude-haiku-5-5'] }];
/** The who-pays read was asked and has had time to be served (the models read is still held). */
const served = async (requests: { path: string }[]) => { await waitFor(() => expect(requests.some(r => r.path.endsWith('/org/agent-ai'))).toBe(true));await new Promise(resolve => setTimeout(resolve, 100)); };
/** The step-models read waits until the test lets it go; every other read is the fixture's. */
function held(body: object) {
 let release: () => void = () => undefined;
 const gate = new Promise<void>(resolve => { release = resolve; });
 const transport = async (r: { path: string }) => {
  if (r.path.endsWith('/org/agent-ai')) return { status: 200, body: rovaraPays };
  if (r.path.endsWith('agent-models')) { await gate;return { status: 200, body: body }; }
  return reply(r as never);
 };
 return { transport, release };
}
const MODELS = { ...models, offered: ['claude-haiku-5-5'] };
describe('AI and spending: the Models title while the models are being read', () => {
 it('never says Rovara\'s AI while the models read is pending, even though Rovara is the source', async () => {
  const read = held({ ...MODELS, sources: GROUPS });
  const { requests } = mount('/app/admin/ai-spending', read.transport);
  const section = await screen.findByRole('region', { name: 'Models' });
  // The who-pays read has been served while the models are still pending.
  await served(requests);
  expect(within(section).getByRole('heading', { name: 'Models you can use' })).toBeTruthy();
  expect(screen.queryByText(/Models offered through Rovara/u)).toBeNull();
  read.release();
  await within(section).findByRole('list', { name: 'Models by source' });
  expect(within(section).getByRole('heading', { name: 'Models you can use' })).toBeTruthy();
  expect(screen.queryByText(/Models offered through Rovara/u)).toBeNull();
 });
 it('names Rovara\'s AI once a flat list has been read and Rovara is the source', async () => {
  const read = held(MODELS);
  const { requests } = mount('/app/admin/ai-spending', read.transport);
  const section = await screen.findByRole('region', { name: 'Models' });
  await served(requests);
  expect(within(section).queryByRole('heading', { name: "Models offered through Rovara's AI" })).toBeNull();
  read.release();
  await waitFor(() => expect(within(section).getByRole('heading', { name: "Models offered through Rovara's AI" })).toBeTruthy());
 });
});
