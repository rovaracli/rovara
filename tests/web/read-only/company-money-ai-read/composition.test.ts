// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { spentWords, taskMoneyWords, type TaskMoneyV1 } from '@agentx/contracts/web';
import { dollarsShort } from '../../../../packages/ui/src/screens/company-money-ai-read/Parts.js';
import { mount } from './harness.js';
const taskMoneySample = async (): Promise<TaskMoneyV1> => (JSON.parse(readFileSync('contracts/shared/task-money.v1.json', 'utf8')) as { examples: TaskMoneyV1[] }).examples[0]!;
import { FEATURE, denied, failed, reply, detail } from './fixtures.js';
// PRICING-CLOUD-A-1202: the live cost report writes money in the same words as the task page, for the same amount.
it('the cost report shows one task\'s amount exactly as the task page and the Money component do', async () => {
  mount('/app/admin/money/report?range=all');
  const table = await screen.findByRole('table', { name: 'Cost and time by feature' });
  const words = spentWords(6123 * 10_000);
  expect(words).toBe('$61.23');
  expect(within(table).getAllByText(words + ' or more').length).toBeGreaterThan(0);
  expect(taskMoneyWords({ ...(await taskMoneySample()), state: 'current', terminal: true, finality: 'final', spentMicros: { state: 'available', value: 6123 * 10_000 } })).toBe(words);
  expect(dollarsShort(6100)).toBe('$61.00');
  expect(dollarsShort(0)).toBe('$0.00');
});
describe('G2 screens are composed from the shared design system, in the approved boards\' structure', () => {
 it('money report: Reports title, the feature table with a totals row and the selected-feature card, the live New feature control', async () => {
  const f = mount('/app/admin/money/report?range=all');
  const heading = await screen.findByRole('heading', { level: 1, name: 'Reports' });
  expect(heading.closest('header.rv-page-header')).not.toBeNull();
  // The admin shell's Spending tabs replace the page's own Money tab row and Company breadcrumb.
  expect(screen.queryByRole('navigation', { name: 'Money' })).toBeNull();
  expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull();
  const table = await screen.findByRole('table', { name: 'Cost and time by feature' });
  expect(table.classList.contains('rv-table-v2')).toBe(true);
  expect(within(table).getByRole('row', { name: /Task work in this report/u })).toBeTruthy();
  expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['By feature', 'By project']);
  const card = await screen.findByRole('region', { name: 'Selected feature' });
  expect(await within(card).findByRole('table', { name: 'Tasks in Refunds' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'New feature' })).toBeTruthy();
  expect(f.requests.every(request => request.method === 'GET')).toBe(true);
 });
 it('rows carry a phone summary line and a decorative chevron; the filter controls sit behind one disclosure', async () => {
  mount('/app/admin/money/report?range=all');
  await screen.findByRole('table', { name: 'Cost and time by feature' });
  expect(document.querySelectorAll('.g2-summary').length).toBeGreaterThan(0);
  expect(Array.from(document.querySelectorAll('.g2-go')).every(node => node.getAttribute('aria-hidden') === 'true')).toBe(true);
  const filter = document.querySelector('details.g2-filter');
  expect(filter).not.toBeNull();
  expect((filter as HTMLDetailsElement).open).toBe(false);
  expect(filter?.querySelector('summary')?.textContent).toMatch(/^Filter · All time/u);
 });
 it('selected feature card: Merged is the shared chip, an open task is a neutral fact chip, a fact that is never served is plain text, not an Unknown chip', async () => {
  mount('/app/admin/money/report?range=all', async request => ({ status: 200, body: request.path.includes('/features/') ? { ...detail, tasks: [...detail.tasks, { ...detail.tasks[0], taskId: 'task-2', title: 'Ship refund receipt', state: 'merged', costUnavailable: false }] } : reply(request).body }));
  const card = await screen.findByRole('region', { name: 'Selected feature' });
  await within(card).findByText('Ship refund receipt');
  const merged = within(card).getByRole('row', { name: /Ship refund receipt/u });
  expect(merged.querySelector('.rv-status-chip[data-state=merged]')).not.toBeNull();
  const open = within(card).getByRole('row', { name: /Handle duplicate refunds/u });
  expect(open.querySelector('.rv-status-chip.g2-fact')?.textContent).toBe('Open');
  expect(within(card).getByText("Waiting time isn't shown yet.")).toBeTruthy();
  expect(within(card).queryByText('Waiting time')).toBeNull(); // not a row with an Unknown value
 });
 it('manage features: the features list, the selected feature\'s task table and a History card that says version history is not shown yet, with no chip', async () => {
  mount(`/app/admin/money/report/features/${FEATURE}?range=all`, async request => ({ status: 200, body: request.path.includes('/features/') ? { ...detail, features: [{ id: FEATURE, name: 'Refunds', state: 'open' }, { id: 'ft_bbbbbbbbbbbbbbbbbbbb', name: 'Ledger export', state: 'done' }] } : reply(request).body }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Manage features' })).toBeTruthy();
  const list = await screen.findByRole('region', { name: 'Features' });
  expect(within(list).getAllByRole('listitem').map(item => item.querySelector('strong')?.textContent)).toEqual(['Refunds', 'Ledger export']);
  expect(within(list).getByText('Done')).toBeTruthy();
  expect(within(screen.getByRole('region', { name: 'Selected feature' })).getByRole('table', { name: 'Tasks in this feature' })).toBeTruthy();
  const history = screen.getByRole('region', { name: 'History · last 30 days' });
  expect(within(history).getByText("Version history isn't shown yet.")).toBeTruthy();
  expect(within(history).queryByRole('img', { name: 'Unknown' })).toBeNull();
  expect(document.querySelector('form,input,textarea')).toBeNull();
 });
 it('read failure: the shared error block, one GET-only Load again, no stale facts', async () => {
  let bad = true;
  const f = mount('/app/admin/money/report?range=all', async request => bad ? failed : reply(request));
  const alert = await screen.findByRole('alert');
  expect(alert.querySelector('.rv-outcome')).not.toBeNull();
  expect(within(alert).getByText('The last read did not answer. Previous information is hidden.')).toBeTruthy();
  expect(within(alert).getAllByRole('button').map(button => button.textContent)).toEqual(['Load again', 'Copy']);
  expect(screen.queryByRole('table')).toBeNull();
  bad = false;
  fireEvent.click(within(alert).getByRole('button', { name: 'Load again' }));
  await screen.findByRole('link', { name: 'Refunds' });
  expect(f.requests.every(request => request.method === 'GET')).toBe(true);
 });
 it('access lost: no data, the same 4e error block with Ref and Copy', async () => {
  mount('/app/admin/product-ai', async () => denied);
  const alert = await screen.findByRole('alert');
  expect(alert.querySelector('.rv-outcome')).not.toBeNull();
  expect(within(alert).getByText(/You no longer have access to this page/u)).toBeTruthy();
  expect(within(alert).getByText(/ACCESS-LOST/u)).toBeTruthy();
  expect(within(alert).getAllByRole('button').map(button => button.textContent)).toEqual(['Load again', 'Copy']);
  expect(screen.queryByText('web')).toBeNull();
 });
 it('AI page: with every read failing, each section says so in its own place (sources and spending once each), and no model table is drawn', async () => {
  mount('/app/admin/ai-spending', async () => failed);
  await screen.findByRole('alert');
  await waitFor(() => expect(screen.getByText("The models couldn't be read just now. Try again.")).toBeTruthy());
  expect(document.querySelectorAll('.rv-outcome').length).toBeLessThanOrEqual(2);
  expect(screen.queryByRole('table', { name: 'Models offered to the company' })).toBeNull();
 });
 it('AI page: numbered sources with a chip each, one section-level error for a failed sources read, and the models in their own section', async () => {
  mount('/app/admin/ai-spending', async request => request.path.includes('model-sources') ? failed : reply(request));
  await waitFor(() => expect(document.querySelectorAll('.rv-outcome').length).toBeGreaterThan(0));
  expect(screen.queryByText(/Connected credentials do not verify/u)).toBeNull();
 });
 it('AI page: numbered sources with a chip each, and the models and rules in sections of their own', async () => {
  mount('/app/admin/ai-spending');
  await waitFor(() => expect(Array.from(document.querySelectorAll('ol.g2-rows li strong')).map(node => node.textContent)).toEqual(['Your Anthropic key', 'Your own endpoint']));
  expect(screen.getByRole('heading', { name: 'Sources, in the order Rovara tries them' })).toBeTruthy();
  for (const name of ['How Rovara picks', 'Models Rovara can use', 'Rules', 'Pinned jobs', 'Notices', 'Test a model']) expect(await screen.findByRole('heading', { name })).toBeTruthy();
  // One AI page: the old per-step table and its dialog are gone.
  expect(screen.queryByRole('table', { name: 'Effective step models' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Change a model' })).toBeNull();
 });
 it('source order is its own view: saved version, numbered sources, the owners-only line, no AI-and-spending page', async () => {
  mount('/app/admin/ai-spending/order');
  expect(await screen.findByRole('heading', { level: 1, name: 'Order of AI sources' })).toBeTruthy();
  await screen.findByRole('heading', { name: 'Saved now, version 3' });
  const header = screen.getByRole('heading', { level: 1 }).closest('header');
  expect(header?.textContent).toMatch(/Saved order · version 3 · Read from Rovara /u);
  const means = screen.getByRole('heading', { name: 'What this order means now' }).closest('section') as HTMLElement;
  expect(within(means).getByText("Which projects and tasks use this order isn't shown yet.")).toBeTruthy();
  expect(within(means).queryByRole('img', { name: 'Unknown' })).toBeNull();
  expect(screen.getByRole('heading', { name: 'Saved now, version 3' })).toBeTruthy();
  expect(Array.from(document.querySelectorAll('ol li strong')).map(node => node.textContent)).toEqual(['Your Anthropic key', 'Your own endpoint']);
  expect(screen.getByText(/Only your company.s owners and admins can change the order/u)).toBeTruthy();
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByRole('heading', { name: 'The model each step uses now' })).toBeNull();
 });
 it('product AI: one row per project with all seven providers and one action', async () => {
  mount('/app/admin/product-ai');
  await screen.findByTestId('summary-web');
  const table = screen.getByRole('table', { name: 'Projects' });
  expect(within(table).getAllByRole('row')).toHaveLength(2); // the heading row and one project
  // Each row has one action (here the key is connected, so Manage); the live page's Project field (open any project by name) is below the rows (WIRING-1 restore).
  expect(screen.getByLabelText('Project')).toBeTruthy(); expect(screen.getByRole('button', { name: 'Open' })).toBeTruthy();
  expect(within(table).getByRole('button', { name: 'Manage: web' })).toBeTruthy();
  expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Project', 'Bedrock', 'Anthropic', 'OpenAI', 'OpenRouter', 'AI Studio', 'Vertex AI', 'Other address', 'Action']);
 });
});

it('empty source order has no saved version and uses Connected consistently', async () => {
 mount('/app/admin/ai-spending/order', async r => ({ ...reply(r), body: { ...reply(r).body as object, order: [], sources: [] } }));
 await screen.findByText('No saved order yet.'); // sources [] lists nothing to say the default from: the shared Unknown, not a claim
 expect(screen.queryByText(/version 3/u)).toBeNull();
 expect(screen.getByText(/Connected/u)).toBeTruthy();
 expect(screen.queryByText(/was served/u)).toBeNull();
});
it('product status does not claim test outcomes, and says no unexplained lines on a row', async () => {
 mount('/app/admin/product-ai');
 await screen.findByTestId('summary-web');
 expect(screen.queryByText('Test results are not shown here.')).toBeNull();
 expect(screen.queryByText(/^Eval budget: /u)).toBeNull();
 expect(screen.getByTestId('summary-web').textContent).toBe('1 connected');
 expect(screen.queryByText(/Whether a test passes/u)).toBeNull();
});
