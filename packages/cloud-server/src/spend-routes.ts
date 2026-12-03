// Company Spending uses the gateway's enforced month, with the existing read-only meter permission.
// The company and role come only from Code's fresh access check; browser selectors are refused.
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import { ensureCompanySettings } from "./company-store.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";
const failure = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
const unavailable = () => failure(503, "RUNTIME_UNAVAILABLE", "Company spending is unavailable right now. Try again.");
const whole = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
async function spending(context: RouteContext): Promise<RouteAnswer> {
 const who = await companyCaller(context);
 if (refused(who)) return who;
 if (!isCompanyAdmin(who.companyRole)) return failure(403, "FORBIDDEN", "Only a company owner or admin can view company spending.");
 if (context.query.size !== 0) return failure(400, "CONFIG_INVALID", "This page does not accept spending selectors.");
 const backend = context.company, meter = backend?.peopleSpend;
 if (backend === undefined || meter?.companyMonth === undefined) return unavailable();
 const month = context.now().toISOString().slice(0, 7);
 try {
  const settings = await ensureCompanySettings(backend.store, who.companyId);
  if (settings === undefined) return unavailable();
  const totals = await meter.companyMonth(who.companyId, month);
  if (context.now().toISOString().slice(0, 7) !== month) return unavailable();
  if (totals === undefined) return { status: 200, body: { month, empty: true } };
  if (![totals.spentMicros, totals.reservedMicros, totals.committed].every(whole) || (totals.provisionalMicros !== undefined && !whole(totals.provisionalMicros))) return unavailable();
  const limit = settings.settings.budgets.companyMonthlyUsdMicros;
  // Meter-to-display mapping (dynamo-meter #close): spent includes estimatedMicros
  // settlements; estimatedMicros is a subset, not an extra charge or a confirmed total.
  // Provisional cut-offs remain in reservedMicros, not spentMicros. "Not yet confirmed"
  // is that provisionalMicros part of committed (spent or held), shown separately without adding it again.
  // committed already contains spent + reserved: left = limit - committed, once.
  return { status: 200, body: {
   month, spentThisMonthUsd: totals.spentMicros / 1_000_000, heldUsd: totals.reservedMicros / 1_000_000,
   ...(limit === null ? {} : { limitUsd: limit / 1_000_000, remainingUsd: (limit - totals.committed) / 1_000_000 }),
   ...(totals.provisionalMicros === undefined ? {} : { provisionalMicros: totals.provisionalMicros }),
  } };
 } catch { return unavailable(); }
}
/**
 * Whether this month's company budget is used up, for any member of the company (the work list's banner). The full read above is for owners and admins and carries
 * figures; this one says only yes or no (Z117: a member sees no company figures), so a member whose tasks wait is told why. Same meter and same arithmetic as the
 * full read: committed (spent plus held) at or over the limit. A company with no saved limit is not "used up": the gateway's own refusal says that.
 */
async function budgetStatus(context: RouteContext): Promise<RouteAnswer> {
 const who = await companyCaller(context);
 if (refused(who)) return who;
 if (context.query.size !== 0) return failure(400, "CONFIG_INVALID", "This page does not accept spending selectors.");
 const backend = context.company, meter = backend?.peopleSpend;
 if (backend === undefined || meter?.companyMonth === undefined) return unavailable();
 const month = context.now().toISOString().slice(0, 7);
 try {
  const settings = await ensureCompanySettings(backend.store, who.companyId);
  if (settings === undefined) return unavailable();
  const totals = await meter.companyMonth(who.companyId, month);
  if (context.now().toISOString().slice(0, 7) !== month) return unavailable();
  const limit = settings.settings.budgets.companyMonthlyUsdMicros;
  if (totals !== undefined && !whole(totals.committed)) return unavailable();
  return { status: 200, body: { month, usedUp: limit !== null && (totals?.committed ?? 0) >= limit } };
 } catch { return unavailable(); }
}
export const SPEND_ROUTES: Route[] = [{ method: "GET", path: /^\/org\/spend$/u, answer: spending }, { method: "GET", path: /^\/org\/budget-status$/u, answer: budgetStatus }];
