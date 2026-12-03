/**
 * The problems a plan's own checks found, one plain sentence each, as the approve_plan card may carry them (`planPoints`, Code #1833: 1 to 6, blocking first, severity "blocking" or "note", the claim they are about
 * by id and text). An older Code serves only the COUNT ("4 problems were found ... and left standing"), so a card without the field shows nothing new. Read tolerantly, never trusted for more than text.
 */
export interface PlanCheckPoint { text: string; severity: string; claimId?: string | undefined; claim?: string | undefined }
/** The most points the card lists (Code sends at most six). */
export const PLAN_CHECK_POINTS_MAX = 6;
const NO_HIDDEN = /^[^\p{Cc}\p{Cf}]*$/u;
const BLOCKING = new Set(["blocking"]);

/** The points on a card (any unknown shape is read as none): plain one-line text, at most 300 characters, in the order Code gave them. */
export function planCheckPointsOf(card: unknown): PlanCheckPoint[] {
 const raw = typeof card === "object" && card !== null ? (card as { planPoints?: unknown }).planPoints : undefined;
 if (!Array.isArray(raw)) return [];
 const points: PlanCheckPoint[] = [];
 for (const entry of raw as unknown[]) {
  if (typeof entry !== "object" || entry === null) continue;
  const { text, severity, claimId, claim } = entry as { text?: unknown; severity?: unknown; claimId?: unknown; claim?: unknown };
  if (typeof text !== "string") continue;
  const one = text.trim();
  if (one === "" || one.length > 300 || !NO_HIDDEN.test(one)) continue;
  points.push({ text: one, severity: typeof severity === "string" ? severity : "", ...(typeof claimId === "string" && claimId !== "" ? { claimId } : {}), ...(typeof claim === "string" && claim.trim() !== "" && claim.length <= 300 && NO_HIDDEN.test(claim) ? { claim: claim.trim() } : {}) });
  if (points.length === PLAN_CHECK_POINTS_MAX) break;
 }
 return points;
}
/** "Must fix" for a blocking problem, "Worth a look" for any other. */
export const planCheckSeverityWords = (severity: string): string => (BLOCKING.has(severity.trim().toLowerCase()) ? "Must fix" : "Worth a look");
/** One point as a line: "Must fix: the plan has no command that runs the change." */
export const planCheckPointWords = (point: PlanCheckPoint): string => planCheckSeverityWords(point.severity) + ": " + point.text;
