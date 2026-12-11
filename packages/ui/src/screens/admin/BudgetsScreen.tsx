import { PageHeader } from "../../design/PageHeader.js";
import { useAdminContext } from "./AdminLayout.js";
import { SpendingSummary, useOrgSpendRead } from "./spending/SpendingSummary.js";
export function BudgetsScreen() {
 const { orgId, developerId, role } = useAdminContext();
 if (role !== "owner" && role !== "admin") return <section><PageHeader focusOnMount title="Spending" /><p role="alert">Only current company owners and admins can view company spending. No amounts are shown.</p></section>;
 return <Spending key={`${orgId}:${developerId}:${role}`} />;
}
function Spending() {
 const { checking } = useAdminContext(), read = useOrgSpendRead(), locked = checking || read.isFetching;
 return <section aria-busy={locked}>
  <PageHeader focusOnMount title="Spending" />
  <SpendingSummary read={read} locked={locked} onRefresh={() => { void read.refetch(); }} />
 </section>;
}
