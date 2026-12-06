// Company Spending uses the gateway's enforced month, with the existing read-only meter permission.
// The company and role come only from Code's fresh access check; browser selectors are refused.
import { monthlyForecast } from "@agentx/contracts";
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import { sendMonthlyAlerts } from "./monthly-alerts.js";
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
  // The 80% and 100% alerts (once per month each) and the forecast, from the same read: the rule is Code's (monthly-limit-alerts.ts).
  await sendMonthlyAlerts({ store: backend.store, audit: context.audit, companyId: who.companyId, month, usedMicros: totals.committed, limitMicros: limit, now: context.now, ...(backend.log === undefined ? {} : { log: backend.log }) });
  const forecast = monthlyForecast({ spentMicros: totals.spentMicros, now: context.now(), ...(limit === null ? {} : { limitMicros: limit }) });
  // Meter-to-display mapping (dynamo-meter #close): spent includes estimatedMicros
  // settlements; estimatedMicros is a subset, not an extra charge or a confirmed total.
  // Provisional cut-offs remain in reservedMicros, not spentMicros. "Not yet confirmed"
  // is that provisionalMicros part of committed (spent or held), shown separately without adding it again.
  // committed already contains spent + reserved: left = limit - committed, once.
  return { status: 200, body: {
   month, spentThisMonthUsd: totals.spentMicros / 1_000_000, heldUsd: totals.reservedMicros / 1_000_000,
   ...(limit === null ? {} : { limitUsd: limit / 1_000_000, remainingUsd: (limit - totals.committed) / 1_000_000 }),
   ...(totals.provisionalMicros === undefined ? {} : { provisionalMicros: totals.provisionalMicros }),
   // Where the month is heading at this pace (decision 6): the page shows the projected total and, when the limit would be reached first, the day. `runsOutOn` is the field the page already reads.
   ...(forecast === undefined ? {} : {
    monthlyForecast: { projectedUsd: forecast.projectedMicros / 1_000_000, dailyRateUsd: forecast.dailyRateMicros / 1_000_000, daysLeft: forecast.daysLeft, ...(forecast.runsOutOn === undefined ? {} : { runsOutOn: forecast.runsOutOn }) },
    ...(forecast.runsOutOn === undefined ? {} : { runsOutOn: forecast.runsOutOn }),
   }),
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
  // Any member's work list asks this, so the alerts do not wait for an owner or admin to open the spending page. Best effort and answered after the yes or no is known.
  if (totals !== undefined) await sendMonthlyAlerts({ store: backend.store, audit: context.audit, companyId: who.companyId, month, usedMicros: totals.committed, limitMicros: limit, now: context.now, ...(backend.log === undefined ? {} : { log: backend.log }) });
  return { status: 200, body: { month, usedUp: limit !== null && (totals?.committed ?? 0) >= limit } };
 } catch { return unavailable(); }
}
export const SPEND_ROUTES: Route[] = [{ method: "GET", path: /^\/org\/spend$/u, answer: spending }, { method: "GET", path: /^\/org\/budget-status$/u, answer: budgetStatus }];
