// Spending, the top of the page (Hybrid 1, DEC 223): real amounts first. Spent this month, held for running work, what is left. Per-person spending is on People and limits.
// The numbers are Cloud's own read (`GET /v1/app/org/spend`, contract v0 `OrgSpendSummaryAddition` plus the optional additions in api/admin-company.ts). A number Cloud
// did not send is not drawn; a page Cloud does not serve says "not connected yet".
import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { Link } from "react-router";
import { Group, Progress, Text } from "@mantine/core";
import { ORG_SPEND_PATH, isNotConnected, readOrgSpend, spendSummary, type OrgSpendRead, type ProjectSpend } from "../../../api/admin-company.js";
import { SPEND_SPLIT_PATH, readSpendSplit, splitSourceLabel, splitStepRows, stillCounting, whoBills, type SpendSplit, type SplitPart } from "../../../api/admin-spend-split.js";
import { clockTime } from "../../session/task-time.js";
import { ApiError, apiError } from "../../../api/errors.js";
import { useAppHost } from "../../../host.js";
import { Banner } from "../../../design/Banner.js";
import { Button } from "../../../design/Button.js";
import { DataTable, type Column } from "../../../design/DataTable.js";
import { Money } from "../../../design/Money.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { AdminSection, NotConnected, SpendMeter, Stat } from "../parts.js";
import { GatewayReadinessBanner, useGatewayReadiness } from "./GatewayReadiness.js";
import { useAdminContext } from "../AdminLayout.js";

/**
 * The spending read, scoped to the signed-in person, company and role like every admin read (dropped when access is lost). It goes straight to the transport, not
 * through the api client: a late answer of 401 after the company or person changed must never start a sign-in redirect for the new scope (the page's own budget read
 * and the identity check do that).
 */
export function useOrgSpendRead() {
 const host = useAppHost(), query = useQueryClient(), { orgId, developerId, role } = useAdminContext(), key = ["admin", "lane-c", "org-spend", orgId, developerId, role];
 useEffect(() => () => { void query.cancelQueries({ queryKey: key, exact: true }); query.removeQueries({ queryKey: key, exact: true }); }, [query, orgId, developerId, role]); // eslint-disable-line react-hooks/exhaustive-deps
 return useQuery({
  queryKey: key, gcTime: 0, enabled: (role === "owner" || role === "admin"), retry: false,
  queryFn: async () => {
   let response;
   try { response = await host.transport.request({ method: "GET", path: ORG_SPEND_PATH }); } catch { throw new ApiError(0, "NETWORK_ERROR", "Couldn't reach Rovara. Check your connection and try again."); }
   if (response.status < 200 || response.status >= 300) throw apiError(response.status, response.body, host.origin);
   try { return readOrgSpend(response.body); } catch { throw new ApiError(502, "INVALID_RESPONSE", "Rovara returned an unreadable response. Reload this page."); }
  },
 });
}

/** The split of the month by AI source and by step, and the tasks begun per project (Code's `report.spend.read`, through Cloud). Asked after the totals have read, scoped like them, and never hides them when it fails. */
function useSpendSplitRead(enabled: boolean) {
 const host = useAppHost(), query = useQueryClient(), { orgId, developerId, role } = useAdminContext(), key = ["admin", "lane-c", "spend-split", orgId, developerId, role];
 useEffect(() => () => { void query.cancelQueries({ queryKey: key, exact: true }); query.removeQueries({ queryKey: key, exact: true }); }, [query, orgId, developerId, role]); // eslint-disable-line react-hooks/exhaustive-deps
 return useQuery({
  queryKey: key, gcTime: 0, enabled: enabled && (role === "owner" || role === "admin"), retry: false,
  queryFn: async () => {
   let response;
   try { response = await host.transport.request({ method: "GET", path: SPEND_SPLIT_PATH }); } catch { throw new ApiError(0, "NETWORK_ERROR", "Couldn't reach Rovara. Check your connection and try again."); }
   if (response.status < 200 || response.status >= 300) throw apiError(response.status, response.body, host.origin);
   try { return readSpendSplit(response.body); } catch { throw new ApiError(502, "INVALID_RESPONSE", "Rovara returned an unreadable response. Reload this page."); }
  },
 });
}

// The server reports a UTC billing month and a calendar-date forecast, not viewer-local instants.
const monthName = (month: string | undefined) => { const at = month === undefined ? Number.NaN : Date.parse(month + "-01T00:00:00Z"); return Number.isNaN(at) ? "this month" : new Date(at).toLocaleString("en-US", { month: "long", timeZone: "UTC" }); };
const dayName = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" });

// An amount stays on one line: Mantine's Text sets its own text-wrap, so `textWrap` is set too (a wrapped "$268." / "about" was clipped by the table).
const numStyle = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", textWrap: "nowrap" } as const;
/** A right-aligned amount. */
const Num = ({ children }: { children: React.ReactNode }) => <Text span ta="right" style={numStyle}>{children}</Text>;
const Muted = ({ children, ...rest }: { children: React.ReactNode; "data-testid"?: string }) => <Text c="dimmed" {...rest}>{children}</Text>;
/** The read's time in the shared clock words ("20:57"), as every other page says a time (W1211-27), never the browser's long date and time. */
const timeOf = (at: number) => (at > 0 ? clockTime(at) : undefined);
const perMerged = (row: ProjectSpend) => row.mergedCount === undefined ? undefined : row.mergedCount > 0 ? row.spentUsd / row.mergedCount : null;
function projectColumns(rows: readonly ProjectSpend[], taskCounts: ReadonlyMap<string, number> | undefined): readonly Column<ProjectSpend>[] {
 return [
  { key: "project", title: "Project", render: row => <b><VisibleText text={row.name} /></b> },
  ...(taskCounts !== undefined && rows.some(row => taskCounts.has(row.name)) ? [{ key: "tasks", title: "Tasks", render: (row: ProjectSpend) => taskCounts.has(row.name) ? <Num>{taskCounts.get(row.name)}</Num> : "" }] : []),
  { key: "merged", title: "Merged", render: row => row.mergedCount === undefined ? "" : <Num>{row.mergedCount}</Num> },
  { key: "spent", title: "Spent", render: row => <Num><Money usd={row.spentUsd} /></Num> },
  { key: "per", title: "Per merged change", render: row => { const per = perMerged(row); return per === undefined ? "" : per === null ? <Text span c="dimmed">None merged yet</Text> : <Num><Money usd={per} /></Num>; } },
 ];
}
/** The sentence under the meter: what is still being counted is inside Spent already, said once and never as "Unavailable". */
function StillCounting({ read, at }: { read: OrgSpendRead; at: number }) {
 const part = stillCounting(read.provisionalMicros, read.provisionalUnread === true);
 if (part === undefined) return null;
 if (part.kind === "unread") return <Muted data-testid="unconfirmed-spend">Couldn&apos;t check the part still being counted. The totals are right as of {timeOf(at) ?? "the last read"}.</Muted>;
 return <Muted data-testid="unconfirmed-spend"><Money usd={part.usd} /> of the {read.spentUsd === undefined ? "month's spending" : <Money usd={read.spentUsd} />} is still being counted and may change by a few cents. It is already in Spent.</Muted>;
}
// "about $268.40" may break after "about" in a narrow card but never inside the amount, so it is shown whole (the column is never clipped).
const AboutMoney = ({ usd, estimated }: { usd: number; estimated: boolean }) => <>{estimated && <Text span c="dimmed">about </Text>}<span style={{ whiteSpace: "nowrap" }}><Money usd={usd} /></span></>;
function BySource({ rows, total }: { rows: readonly SplitPart[]; total: number }) {
 const columns: readonly Column<SplitPart>[] = [
  { key: "source", title: "Source", render: row => <><b><VisibleText text={splitSourceLabel(row.name)} /></b>{row.note !== undefined && <Text size="sm" c="dimmed"><VisibleText text={row.note} /></Text>}</> },
  { key: "bills", title: "Who bills you", render: row => <span className="rv-wrap-cell">{whoBills(row.name)}</span> },
  { key: "spent", title: "Spent", render: row => <span className="rv-wrap-cell" style={{ fontVariantNumeric: "tabular-nums", textAlign: "right", display: "block" }}><AboutMoney usd={row.spentUsd} estimated={row.estimated} /></span> },
 ];
 return <AdminSection title="By AI source" note="Who sends the bill for the AI the tasks used.">
  <DataTable caption="Spending by AI source" columns={columns} rows={rows} rowKey={row => row.name} />
  <Group justify="space-between" py="xs"><b>Total</b><b style={numStyle}><Money usd={total} /></b></Group>
  {rows.some(row => row.estimated) && <Muted>&quot;About&quot; means Rovara worked the amount out from usage. The final number is on that company&apos;s own bill.</Muted>}
 </AdminSection>;
}
function ByStep({ parts, total }: { parts: readonly SplitPart[]; total: number }) {
 const rows = splitStepRows(parts), top = Math.max(...rows.map(row => row.spentUsd), 0);
 const columns: readonly Column<(typeof rows)[number]>[] = [
  { key: "step", title: "Step", render: row => <><b><VisibleText text={row.step} /></b>{row.note !== undefined && <Text size="sm" c="dimmed"><VisibleText text={row.note} /></Text>}</> },
  { key: "bar", title: "Share", render: row => <Progress aria-hidden="true" size="sm" value={top > 0 ? Math.round((row.spentUsd / top) * 100) : 0} miw={100} /> },
  { key: "spent", title: "Spent", render: row => <Num><AboutMoney usd={row.spentUsd} estimated={row.estimated} /></Num> },
 ];
 return <AdminSection title="By step" note="The same four step names as on Models, How we work and the task page.">
  <DataTable caption="Spending by step" columns={columns} rows={rows} rowKey={row => row.step} />
  <Group justify="space-between" py="xs"><b>Total</b><b style={numStyle}><Money usd={total} /></b></Group>
 </AdminSection>;
}
/** The split, under the totals. It is Code's own read, so it can fail or be missing without touching the totals above: a Code that does not serve it draws nothing, and any other failure says so once, with Try again. */
function SpendSplitSection({ split, month }: { split: UseQueryResult<SpendSplit>; month: string | undefined }) {
 if (split.isPending) return <Skeleton label="Loading the split of spending" />;
 if (split.isError) {
  if (isNotConnected(split.error)) return null;
  return <AdminSection title="Split of spending"><div role="alert" data-testid="spend-split-error"><Banner tone="danger" title="Couldn't load the split by AI source and step." action={<Button disabled={split.isFetching} onClick={() => { void split.refetch(); }}>Try again</Button>}><p>The totals above are right.</p></Banner></div></AdminSection>;
 }
 // A split of another month than the totals (the month turned over between the two reads) is not drawn beside them.
 if (month !== undefined && split.data.month !== month) return null;
 const { bySource, byStep, spentUsd } = split.data;
 // A month with nothing in either list draws no heading and no table (the totals above already say so).
 if (bySource.length === 0 && byStep.length === 0) return null;
 return <div data-spend-split="" data-testid="spend-split">{bySource.length > 0 && <BySource rows={bySource} total={spentUsd} />}{byStep.length > 0 && <ByStep parts={byStep} total={spentUsd} />}</div>;
}

export function SpendingSummary({ read, onRefresh, locked = false }: { read: UseQueryResult<OrgSpendRead>; onRefresh?: () => void; locked?: boolean }) {
 const readiness = useGatewayReadiness();
 const split = useSpendSplitRead(read.isSuccess && read.data.empty !== true);
 const summary = useMemo(() => (read.data === undefined ? undefined : spendSummary(read.data)), [read.data]);
 if (read.isPending) return <Skeleton label="Loading spending" />;
 if (read.isError) {
  if (isNotConnected(read.error)) return <><GatewayReadinessBanner readiness={readiness} /><AdminSection title="This month"><NotConnected what="Company spending">Try again later.</NotConnected></AdminSection></>;
  const forbidden = read.error instanceof ApiError && read.error.status === 403;
  return <><GatewayReadinessBanner readiness={readiness} /><AdminSection title="This month"><div role="alert" className="rv-banner rv-banner-danger" data-testid="spend-error"><span><b>{forbidden ? "You don't have permission to view spending." : "Couldn't load spending."}</b> No amounts are shown.</span><Button disabled={read.isFetching} onClick={() => { void read.refetch(); }}>Try again</Button></div></AdminSection></>;
 }
 const data = read.data, s = summary!, month = monthName(data.month), at = timeOf(read.dataUpdatedAt);
 if (data.empty === true) return <><GatewayReadinessBanner readiness={readiness} /><AdminSection title="This month"><Text inherit component="p" c="dimmed">No AI spending recorded yet this month</Text></AdminSection></>;
 if (s.state === "unknown") return <><GatewayReadinessBanner readiness={readiness} /><AdminSection title="This month"><NotConnected what="This month's spending numbers" /></AdminSection></>;
 return <>
  <GatewayReadinessBanner readiness={readiness} />
  {s.state === "over" && <Banner tone="danger" title="This month's budget is used up" action={<Link className="rv-button rv-button-secondary" to="/app/admin/ai-spending">Raise the limit</Link>}><p>{s.overUsd > 0 ? <><Money usd={s.overUsd} /> over. </> : null}New tasks wait in the queue. Running tasks finish their current step.</p></Banner>}
  {s.state === "near" && <Banner tone="warning" title="Close to this month's limit"><p><Money usd={s.remainingUsd ?? 0} /> left of <Money usd={s.limitUsd ?? 0} />.{data.runsOutOn !== undefined ? ` At this pace it runs out on ${dayName(data.runsOutOn)} (UTC date).` : ""}</p></Banner>}
  <AdminSection title={`${month === "this month" ? "This month" : month} so far`} actions={<Group gap="sm"><Text span size="sm" c="dimmed">UTC billing month{at === undefined ? "" : ` \u00b7 updated ${at}`}</Text>{onRefresh !== undefined && <Button aria-label="Refresh spending" aria-disabled={locked} onClick={() => { if (!locked) onRefresh(); }}>Refresh</Button>}</Group>}>
   <div className="rv-stats" data-month="" aria-label={`Spending in ${month}`} role="group">
    <Stat label="Spent">{s.spentUsd === undefined ? "Not read" : <Money usd={s.spentUsd} />}</Stat>
    {s.heldUsd !== undefined && <Stat label="Held for running work" note="Set aside until the work ends">{<Money usd={s.heldUsd} />}</Stat>}
    <Stat label="Left this month" {...(s.state === "over" ? { tone: "bad" as const } : s.state === "near" ? { tone: "warn" as const } : {})} note={s.limitUsd === undefined ? "No company limit is saved yet, so AI work waits until one is set" : s.state === "over" ? "Used up" : data.runsOutOn !== undefined ? `Runs out around ${dayName(data.runsOutOn)} (UTC date)` : undefined}>{s.remainingUsd === undefined ? "Not read" : s.remainingUsd < 0 ? <>{"\u2212"}<Money usd={-s.remainingUsd} /></> : <Money usd={s.remainingUsd} />}</Stat>
    {s.limitUsd !== undefined && <Stat label="Monthly limit"><Money usd={s.limitUsd} /></Stat>}
    {data.forecast !== undefined && <Stat label="Forecast for the month" note={data.forecast.runsOutOn !== undefined ? `At this pace the limit is reached on ${dayName(data.forecast.runsOutOn)} (UTC date)` : s.limitUsd !== undefined ? "At this pace it stays under the limit" : "At this pace"}><Money usd={data.forecast.projectedUsd} /></Stat>}
   </div>
   {s.usedFraction !== undefined && <SpendMeter used={(s.spentUsd ?? 0) / (s.limitUsd ?? 1)} held={s.heldFraction ?? 0} bad={s.state === "over"} label={`${Math.round(s.usedFraction * 100)}% of this month's limit used or held`} />}
   <StillCounting read={data} at={read.dataUpdatedAt} />
  </AdminSection>
  <SpendSplitSection split={split} month={data.month} />
  {data.projects !== undefined && <AdminSection title="By project">{data.projects.length === 0 ? <Text inherit component="p" c="dimmed">No project has spent anything this month.</Text> : <DataTable caption="Spending by project" columns={projectColumns(data.projects, split.data?.taskCounts)} rows={data.projects} rowKey={row => row.name} />}</AdminSection>}
  <Text inherit component="p" c="dimmed">Each person&apos;s spending against their own limit is on <Link to="/app/admin/money/people">People and limits</Link>. Every limit, from the company down, is on <Link to="/app/admin/money/limits">Limits</Link>.</Text>
  <Text inherit component="p" c="dimmed"><Link to="/app/admin/audit">Changes to limits are recorded in the audit.</Link></Text>
 </>;
}
