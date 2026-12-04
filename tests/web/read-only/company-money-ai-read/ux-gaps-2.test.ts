// @vitest-environment jsdom
// UX-GAPS-2 / AI-SETTINGS-BUILD-1202: "AI your app uses (for testing)". Add a provider opens its panel under the row and scrolls it into view with the cursor on the first provider; nothing is chosen for the
// person; each row says all seven providers; the two unexplained lines are gone; one list, from one source, and the header counts what it lists; projects the side menu lacks sit apart, with the reason.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AppNavSchema } from '@agentx/contracts/web';
import { mount } from './harness.js';
import { product, reply, report, scope } from './fixtures.js';
const identity = { developer: { id: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { orgId: scope.orgId, name: 'Acme', plan: 'team' }, identities: [] };
const transport = async (r: Parameters<typeof reply>[0]) => r.path === '/v1/app/me' ? { status: 200, body: identity } : reply(r);
const noKey = async (r: Parameters<typeof reply>[0]) => r.path === '/v1/app/projects/web/product-ai' ? { status: 200, body: { ...(reply(r).body as object), key: { connected: false } } } : transport(r);
const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
beforeEach(() => localStorage.clear());
afterEach(() => { if (original !== undefined) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', original); });
const spyOnScroll = () => { const scroll = vi.fn(); Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, writable: true, value: scroll }); return scroll; };
const nav = (names: string[]) => ({ status: 200, body: AppNavSchema.parse({ me: { developerId: scope.developerId, name: 'Priya', orgRole: 'admin' }, org: { name: 'Acme' }, homeCount: 0, projects: names.map(name => ({ name, agents: [] })), shared: { agents: [], sessions: [] }, features: { localAgents: false, usage: false, admin: true, chains: false, notices: false, describe: false } }) });
const other = (name: string) => ({ ...(reply({ method: 'GET', path: '/v1/app/projects/web/product-ai' }).body as object), project: name });

it('Add a provider brings the panel into view and puts the cursor on the first provider; nothing is chosen', async () => {
 const scroll = spyOnScroll();
 mount('/app/admin/product-ai', noKey);
 fireEvent.click(await screen.findByRole('button', { name: 'Add a provider: web' }));
 const panel = await screen.findByRole('region', { name: 'Add an AI provider to web' });
 await waitFor(() => { expect(document.activeElement).toBe(within(panel).getAllByRole('radio')[0]); });
 expect(scroll).toHaveBeenCalled();
 expect(scroll.mock.contexts.at(-1)).toBe(panel);
 expect(within(panel).getAllByRole('radio').filter(radio => radio.getAttribute('aria-checked') === 'true')).toHaveLength(0);
 expect(within(panel).queryByLabelText('Paste the AI Studio key')).toBeNull();
 // Each choice says what you need; the address says it is for company admins.
 expect(within(panel).getByText('An Anthropic API key.')).toBeTruthy();
 expect(within(panel).getByText('Company admin')).toBeTruthy();
});

it('pressing Add a provider again brings it into view again', async () => {
 const scroll = spyOnScroll();
 mount('/app/admin/product-ai', noKey);
 const add = await screen.findByRole('button', { name: 'Add a provider: web' });
 fireEvent.click(add);
 await screen.findByRole('region', { name: 'Add an AI provider to web' });
 await waitFor(() => { expect(scroll).toHaveBeenCalledTimes(1); });
 fireEvent.click(add);
 await waitFor(() => { expect(scroll).toHaveBeenCalledTimes(2); });
});

it('a row says all seven providers, names no unexplained lines, and says there is no provider yet', async () => {
 mount('/app/admin/product-ai', noKey);
 const row = await screen.findByTestId('row-web');
 expect((await within(row).findByTestId('summary-web')).textContent).toBe('No provider yet');
 expect(within(row).getAllByRole('cell').slice(1, 8).map(cell => cell.textContent)).toEqual(Array(7).fill('not connected'));
 expect(screen.queryByText('Test results are not shown here.')).toBeNull();
 expect(screen.queryByText(/^Eval budget: /u)).toBeNull();
 expect(screen.queryByText(/AI Studio key not connected/u)).toBeNull();
 expect(screen.getByRole('heading', { level: 1 }).closest('header')?.textContent).toContain('1 project · 0 with a provider');
});

it('the list is the projects the side menu lists, and the header counts exactly those rows', async () => {
 const f = mount('/app/admin/product-ai', async r => {
  if (r.path === '/v1/app/nav') return nav(['web', 'quiet']);
  if (r.path === '/v1/app/projects/quiet/product-ai') return { status: 200, body: other('quiet') };
  return transport(r);
 });
 expect(await screen.findByTestId('row-quiet')).toBeTruthy();
 expect(within(screen.getByRole('table', { name: 'Projects' })).getAllByRole('row')).toHaveLength(3);
 expect(screen.getByRole('heading', { level: 1 }).closest('header')?.textContent).toContain('2 projects');
 expect(f.requests.some(r => r.path === '/v1/app/projects/quiet/product-ai')).toBe(true);
});

it('a project the report knows but the side menu does not sits under its own heading, with the reason: archived, or not yours', async () => {
 mount('/app/admin/product-ai', async r => {
  if (r.path === '/v1/app/org/report') return { status: 200, body: { ...report, projects: ['web', 'old-app', 'theirs', 'gone'] } };
  if (r.path === '/v1/app/projects/old-app/lifecycle') return { status: 200, body: { status: 'archived', actions: ['restore'] } };
  if (r.path === '/v1/app/projects/theirs/lifecycle') return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'project not found' } } };
  if (r.path === '/v1/app/projects/gone/lifecycle') return { status: 200, body: { status: 'active', actions: [] } };
  if (r.path.endsWith('/product-ai')) return { status: 200, body: other(r.path.split('/')[4]!) };
  return transport(r);
 });
 const heading = await screen.findByRole('heading', { name: 'Other projects (archived or not yours) (3)' });
 expect(heading).toBeTruthy();
 expect((await screen.findByTestId('note-old-app')).textContent).toBe('Archived');
 expect((await screen.findByTestId('note-theirs')).textContent).toBe('Not yours: you are not a member of it, or it no longer exists');
 expect((await screen.findByTestId('note-gone')).textContent).toBe('Not in your side menu');
 // The count in the header is the rows above the heading, never the others.
 expect(screen.getByRole('heading', { level: 1 }).closest('header')?.textContent).toContain('1 project ·');
 expect(within(screen.getByRole('table', { name: 'Projects' })).queryByText('old-app')).toBeNull();
 expect(within(screen.getByRole('table', { name: 'Other projects' })).getByText('old-app')).toBeTruthy();
});

it('no projects at all says so and offers to onboard one', async () => {
 mount('/app/admin/product-ai', async r => r.path === '/v1/app/nav' ? nav([]) : r.path === '/v1/app/org/report' ? { status: 200, body: { ...report, projects: [] } } : transport(r));
 expect((await screen.findByTestId('no-projects')).textContent).toContain('No projects yet');
 expect(screen.getByRole('link', { name: 'Onboard a project' }).getAttribute('href')).toBe('/app/onboard');
});

it('no project has a provider: the page says that is fine if the app does not call AI', async () => {
 mount('/app/admin/product-ai', noKey);
 expect((await screen.findByTestId('none-yet')).textContent).toContain('No project can call AI yet');
 expect(screen.getByTestId('none-yet').textContent).toContain('there is nothing to do here');
});
void product;
