// The company's monthly limit alerts (owner decisions 2026-12-06, "cost controls", decision 6): a warning when the month's spend reaches 80% of the limit and again at 100%, each ONCE per company per month.
//
// The rule is Rovara Code's, one source (`monthlyAlertsDue`, `monthlyAlertKey`, `MONTHLY_ALERT_LEVELS` in monthly-limit-alerts.ts): this file only reads the spend, asks the rule what is due, writes the one-per-month row
// with a condition that it is absent (`CompanyStore.claimMonthlyAlert`, so two servers racing over the same crossing write ONE alert) and records the alert in the company audit, which only company owners and admins
// read. Who is told is therefore fixed by where the alert lands, never by anything a request carries: the audit page (company owner or admin), and the spending page and the banner above the work list, which read the same month.
// Cloud has no email or chat sender of its own; this is the existing path (the audit, the spending read) and it is the only one used.
//
// Called with the spend a read has just made (the spending read for owners and admins, and the banner's yes/no read that any member's work list asks), so the alert does not wait for an admin to open a page.
// Best effort: the read that called it never fails or waits on it, and a failure leaves the row unwritten so the next read tries again.
import { MONTHLY_ALERT_LEVELS, monthlyAlertKey, monthlyAlertsDue, type MonthlyAlertLevel } from "@agentx/contracts";
import { auditIdFrom, recordCloudAction, type CloudAuditStore } from "./audit-log.js";
import type { CompanyStore } from "./company-store.js";

/** The alert's detail in fixed words: the level, the month and the figures in whole micro-dollars. */
const detailOf = (level: MonthlyAlertLevel, month: string, spentMicros: number, limitMicros: number): string => `level=${level} month=${month} spent=${String(Math.round(spentMicros))} limit=${String(Math.round(limitMicros))}`;

export interface MonthlyAlertInput {
  store: Pick<CompanyStore, "sentMonthlyAlerts" | "claimMonthlyAlert">;
  audit: Pick<CloudAuditStore, "append"> | undefined;
  companyId: string;
  /** The month the figures belong to ("2026-12", UTC). */
  month: string;
  /** What the month has used: spent plus held (the same figure the banner calls used up). */
  usedMicros: number;
  limitMicros: number | null;
  now: () => Date;
  log?: (event: Record<string, unknown>) => void;
}

/** The levels this call alerted (empty when none was due or another caller already wrote them). Never throws. */
export async function sendMonthlyAlerts(input: MonthlyAlertInput): Promise<MonthlyAlertLevel[]> {
  const { companyId, month, usedMicros, limitMicros } = input;
  if (limitMicros === null) return [];
  // Nothing is due below the first level: no store is asked, so the banner's frequent read costs nothing in the common case.
  if (monthlyAlertsDue({ spentMicros: usedMicros, limitMicros, sent: [] }).length === 0) return [];
  const told: MonthlyAlertLevel[] = [];
  try {
    const sent = await input.store.sentMonthlyAlerts(companyId, month);
    for (const level of monthlyAlertsDue({ spentMicros: usedMicros, limitMicros, sent })) {
      // The condition decides who writes it: the caller that gets true records the alert; everyone else leaves it alone.
      if (!(await input.store.claimMonthlyAlert(companyId, month, level, input.now().toISOString()))) continue;
      told.push(level);
      if (input.audit === undefined) continue;
      try {
        await recordCloudAction(input.audit, {
          companyId, actor: { developerId: "system", name: "Rovara", type: "system" }, action: "company.budget.alert", via: "system", subject: `monthly_limit:${month}`,
          detail: detailOf(level, month, usedMicros, limitMicros), id: auditIdFrom(monthlyAlertKey(companyId, month, level)),
        }, input.now);
      } catch { input.log?.({ event: "cloud.audit_failed", action: "company.budget.alert", companyId }); }
    }
  } catch { input.log?.({ event: "cloud.monthly_alert_failed", companyId }); }
  return told;
}

/** The share each level is reached at, for the words that say it ("80%"). */
export const alertPercent = (level: MonthlyAlertLevel): number => Math.round((MONTHLY_ALERT_LEVELS.find((entry) => entry.level === level)?.ratio ?? 1) * 100);
