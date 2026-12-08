import type { ReactNode } from "react";
import { Link } from "react-router";
import { isNotConnected, spendSummary } from "../../api/admin-company.js";
import { Banner } from "../../design/Banner.js";
import { Money } from "../../design/Money.js";
import { PageHeader } from "../../design/PageHeader.js";
import { visibleText } from "../../design/VisibleText.js";
import { useOrgSpendRead } from "../admin/spending/SpendingSummary.js";
import { GatewayReadinessBanner, useGatewayReadiness } from "../admin/spending/GatewayReadiness.js";
import { CompanyRepeatsLine } from "../project/lessons/RepeatsLine.js";
import { useCompanyReadScope } from "./ReadEntry.js";
import { ReadState, shownFacts } from "./ReadState.js";
import { Chevron, ReadSection, Rows } from "./parts.js";
import { membersReader, useCompanyRead } from "./read-model.js";

const people = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;
const names = (list: readonly string[]) => list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]!}`;

function Destination({ to, label, title, children }: { to: string; label: string; title: string; children: ReactNode }) {
 return <li><Link aria-label={label} to={to}><div><h3>{title}</h3><p>{children}</p></div><Chevron /></Link></li>;
}

/** This month's money, read from the same spending read the Spending page uses; never an invented amount. */
function MoneyLine() {
 const spend = useOrgSpendRead(), summary = spend.data === undefined ? undefined : spendSummary(spend.data);
 if (spend.isPending) return <span>Reading this month&apos;s spending</span>;
 if (!spend.isError && spend.data?.empty === true) return <span>No AI spending recorded yet this month</span>;
 if (summary === undefined || summary.state === "unknown") return isNotConnected(spend.error) || summary?.state === "unknown" ? <span data-testid="not-connected">Spending numbers aren&apos;t connected yet</span> : <span role="alert" data-testid="spend-error">Couldn&apos;t load spending.</span>;
 return <span data-testid="overview-spend">{summary.spentUsd === undefined ? "Spent this month: unavailable" : <><Money usd={summary.spentUsd} /> spent this month</>}
  {summary.limitUsd === undefined ? " · no company limit is saved yet, so AI work waits until one is set" : <> of <Money usd={summary.limitUsd} /></>}
  {summary.remainingUsd !== undefined && summary.limitUsd !== undefined && (summary.remainingUsd < 0 ? <> · <Money usd={-summary.remainingUsd} /> over</> : <> · <Money usd={summary.remainingUsd} /> left</>)}</span>;
}
function OverBudget() {
 const spend = useOrgSpendRead(), summary = spend.data === undefined ? undefined : spendSummary(spend.data);
 if (summary?.state !== "over") return null;
 return <Banner tone="danger" title="This month's budget is used up" action={<Link className="rv-button rv-button-secondary" to="/app/admin/money/budgets">Open Spending</Link>}><p>New tasks wait in the queue. Running tasks finish their current step.</p></Banner>;
}

/** The company's people could not be read: said plainly, with a next step. The links to Spending and People below still work; the reference below the buttons is for support. */
export const OVERVIEW_READ_FAILED = { happened: "Rovara couldn't load the people in your company, so the owners and the head count are left out.", next: "Choose Load again. If it keeps failing, send the reference below to Rovara support." } as const;

export function CompanyOverviewReadScreen() {
// The company pages list does not wait for the member read (like the page it replaces, the money line has its own read); the people count appears only when the member read is confirmed.
 const scope = useCompanyReadScope(), members = useCompanyRead(scope, "members", "/v1/app/org/members", membersReader), readiness = useGatewayReadiness();
 const known = shownFacts(members).data;
 return <ReadState read={members} label="Company overview" refreshLabel="Refresh" code="COMPANY-HOME-READ-FAILED" failure={OVERVIEW_READ_FAILED}
  header={(data, readAt) => {
   const owners = data?.members.filter(member => member.role === "owner").map(member => visibleText(member.name)) ?? [];
   const meta = data === undefined ? undefined : [owners.length > 0 ? `Owners: ${names(owners)}` : undefined, people(data.members.length), readAt === undefined ? undefined : `Read\u00a0from\u00a0Rovara\u00a0${readAt}`].filter(Boolean).join(" · ");
   return <PageHeader focusOnMount title={scope.company} {...(meta === undefined ? {} : { meta })} />;
  }}
  before={<><GatewayReadinessBanner readiness={readiness} /><OverBudget /><CompanyRepeatsLine enabled={!members.isPending} /></>}
  after={<>  <ReadSection title="At a glance">
   <Rows label="Company destinations">
    <Destination to="/app/admin/people" label="Open People and access" title="People and access">{known === undefined ? "Roles and project access" : <><span data-testid="overview-people">{people(known.members.length)}</span> · {known.members.filter(member => member.role === "owner" || member.role === "admin").length} owners and admins · roles and project access</>}</Destination>
    <Destination to="/app/admin/money/budgets" label="Open Spending" title="Spending"><MoneyLine /> · limits, who pays, the report</Destination>
   </Rows>
   <p className="rv-car-note">Everything else is in the menu on the left. Nothing is edited on this page.</p>
  </ReadSection>
 </>}>{() => null}</ReadState>;
}
