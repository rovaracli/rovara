// "AI sources" (mocks 12-11 frame 10): every connected source is a row, the ones in the order first with their place, then a connected one the order leaves out, so "3 connected, 2 in your order" matches the list.
// Built from the one model-sources read (order and sources[]: connected, available, inOrder). Nothing is added that the read does not say.
import type { ReactNode } from 'react';
import { Text } from '@mantine/core';
import { DataTable, type Column } from '../../design/DataTable.js';
import { whoBills } from '../../api/admin-spend-split.js';
import { OWN_KEY_CHECKED_AFTER, sourceLabel, type SourceOrderId } from '../admin/models/source-order.js';
import { Card, FactChip, Unknown } from './Parts.js';
type Fact = { source: SourceOrderId; available: boolean; connected: boolean | null };
export type SourceRow = { id: SourceOrderId; place: string; state: 'connected' | 'not-connected' | 'not-available' | 'unknown'; inOrder: boolean };
const ORDINAL = ['1st', '2nd', '3rd'];
const ordinal = (index: number) => ORDINAL[index] ?? `${String(index + 1)}th`;
const stateOf = (fact: Fact | undefined): SourceRow['state'] => fact === undefined ? 'unknown' : !fact.available ? 'not-available' : fact.source === 'rovara' ? 'connected' : fact.connected === true ? 'connected' : fact.connected === false ? 'not-connected' : 'unknown';
/** The rows: the order first, then each connected company source the order leaves out ("Not used"). A source that is neither in the order nor connected is a choice to connect, not a row. */
export function sourceRows(snapshot: { order: readonly SourceOrderId[]; sources: readonly Fact[] }): SourceRow[] {
 const find = (id: SourceOrderId) => snapshot.sources.find(item => item.source === id);
 const inOrder = snapshot.order.map((id, index) => ({ id, place: ordinal(index), state: stateOf(find(id)), inOrder: true }));
 const left = snapshot.sources.filter(item => item.source !== 'rovara' && item.connected === true && !snapshot.order.includes(item.source)).map(item => ({ id: item.source, place: 'Not used', state: stateOf(item), inOrder: false }));
 return [...inOrder, ...left];
}
export const connectedCount = (rows: readonly SourceRow[]) => rows.filter(row => row.state === 'connected').length;
const chip = (state: SourceRow['state']) => state === 'connected' ? <FactChip icon="tick">Connected</FactChip> : state === 'not-connected' ? <FactChip dashed>Not connected</FactChip> : state === 'not-available' ? <FactChip dashed>Not available</FactChip> : <Unknown />;
type Snapshot = { order: readonly SourceOrderId[]; sources: readonly Fact[] };
/** The card shell stays mounted while the read loads or fails, so "Connect company AI" and its open dialog never unmount with the read. */
/**
 * The one wording for the counts, from the same rows the table lists: "3 connected · 2 in your order". With no order saved Rovara's AI is the source in use, so the second half says that
 * ("1 connected · Rovara's AI in use"), never "0 in your order". Nothing when the read left a source's state unanswered or listed no row. The page shows it once, on this card.
 */
export function sourceCountWords(snapshot: Snapshot): string | undefined {
 const rows = sourceRows(snapshot);
 if (snapshot.sources.length === 0 || rows.length === 0 || rows.some(row => row.state === 'unknown')) return undefined;
 const inOrder = rows.filter(row => row.inOrder).length;
 return `${String(connectedCount(rows))} connected · ${snapshot.order.length === 0 ? "Rovara's AI in use" : `${String(inOrder)} in your order`}`;
}
export function SourcesCard({ snapshot, actions, children }: { snapshot: Snapshot | undefined; actions: ReactNode; children: ReactNode }) {
 const words = snapshot === undefined ? undefined : sourceCountWords(snapshot);
 return <Card title="AI sources" label="Source inventory" sub="Rovara tries the first source. If it can't answer, it tries the next one." actions={<>{words !== undefined && <span className="g2-sec-right" data-testid="source-count">{words}</span>}{actions}</>}>{children}</Card>;
}
export function SourcesBody({ snapshot }: { snapshot: Snapshot }) {
 const rows = sourceRows(snapshot);
 const columns: readonly Column<SourceRow>[] = [
  { key: 'order', title: 'Order', render: row => <Text span fw={700} {...(row.inOrder ? {} : { c: 'dimmed' })}>{row.place}</Text> },
  { key: 'source', title: 'Source', render: row => <><b>{sourceLabel(row.id)}</b>{!row.inOrder && <Text size="sm" c="dimmed">Connected, but not in the order</Text>}</> },
  { key: 'bills', title: 'Who bills you', render: row => whoBills(row.id) },
  { key: 'state', title: 'State', render: row => chip(row.state) },
 ];
 return <>
  {rows.length === 0 ? null : <DataTable caption="AI sources" columns={columns} rows={rows} rowKey={row => row.id} />}
  {rows.some(row => row.state === 'connected' && row.id !== 'rovara') && <Text size="sm" c="dimmed" mt="sm">{OWN_KEY_CHECKED_AFTER}</Text>}
 </>;
}
