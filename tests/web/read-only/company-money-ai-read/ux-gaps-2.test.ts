// @vitest-environment jsdom
// UX-GAPS-2: "AI for this app". Add a key opens its form below the whole project list, so the press looked like it did nothing: the form now scrolls into view and the provider picker takes
// the cursor. The picker asks ("Choose"), each row names the providers that are connected, the two unexplained lines are gone, and the header counts the projects the side menu lists.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AppNavSchema } from '@agentx/contracts/web';
import { mount } from './harness.js';
import { reply, scope } from './fixtures.js';
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const transport = async (r: Parameters<typeof reply>[0]) => r.path === '/v1/app/me' ? { status: 200, body: identity } : reply(r);
const noKey = async (r: Parameters<typeof reply>[0]) => r.path === '/v1/app/projects/web/product-ai' ? { status: 200, body: { ...(reply(r).body as object), key: { connected: false } } } : transport(r);
const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
beforeEach(() => localStorage.clear());
afterEach(() => { if (original !== undefined) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', original); });
const spyOnScroll = () => { const scroll = vi.fn(); Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, writable: true, value: scroll }); return scroll; };

it('Add a key brings the form into view and puts the cursor on the provider picker, which asks "Choose"', async () => {
 const scroll = spyOnScroll();
 mount('/app/admin/product-ai', noKey);
 fireEvent.click(await screen.findByRole('button', { name: 'Add a key to web' }));
 const form = await screen.findByRole('region', { name: 'Add a product AI key to web' });
 const picker = within(form).getByLabelText<HTMLSelectElement>('AI provider');
 await waitFor(() => { expect(document.activeElement).toBe(picker); });
 expect(scroll).toHaveBeenCalled();
 expect(scroll.mock.contexts.at(-1)).toBe(form);
 expect(picker.value).toBe('');
 expect(within(form).queryByLabelText('Paste the AI Studio key')).toBeNull();
});

it('pressing Add a key again, with the form already open, brings it into view again', async () => {
 const scroll = spyOnScroll();
 mount('/app/admin/product-ai', noKey);
 const add = await screen.findByRole('button', { name: 'Add a key to web' });
 fireEvent.click(add);
 await screen.findByRole('region', { name: 'Add a product AI key to web' });
 await waitFor(() => { expect(scroll).toHaveBeenCalledTimes(1); });
 fireEvent.click(add);
 await waitFor(() => { expect(scroll).toHaveBeenCalledTimes(2); });
});

it('a row names the providers that are connected, or says there is no key, and carries no unexplained lines', async () => {
 mount('/app/admin/product-ai', noKey);
 expect(await screen.findByText('No key connected')).toBeTruthy();
 expect(screen.queryByText('Test results are not shown here.')).toBeNull();
 expect(screen.queryByText(/^Eval budget: /u)).toBeNull();
 expect(screen.queryByText(/AI Studio key not connected/u)).toBeNull();
});

it('the list is the projects the side menu lists, not the cost report (which has gone projects and leaves out ones with no spend)', async () => {
 const f = mount('/app/admin/product-ai', async r => {
  if (r.path === '/v1/app/nav') return { status: 200, body: AppNavSchema.parse({ me: { developerId: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { name: 'Acme' }, homeCount: 0, projects: [{ name: 'web', agents: [] }, { name: 'quiet', agents: [] }], shared: { agents: [], sessions: [] }, features: { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false } }) };
  if (r.path === '/v1/app/projects/quiet/product-ai') return { status: 200, body: { ...(reply({ ...r, path: '/v1/app/projects/web/product-ai' }).body as object), project: 'quiet' } };
  return transport(r);
 });
 expect(await screen.findByRole('button', { name: 'Replace the key on quiet' })).toBeTruthy();
 expect(screen.getByText(/^2 projects/u)).toBeTruthy();
 expect(f.requests.some(r => r.path === '/v1/app/projects/quiet/product-ai')).toBe(true);
});
