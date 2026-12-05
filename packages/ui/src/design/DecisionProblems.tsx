import { List, Text } from "@mantine/core";
import type { DecisionDetailGroup } from "@agentx/contracts/web";
import { MantineAppearance } from "./MantineAppearance.js";
import { VisibleText } from "./VisibleText.js";
import { planCheckPointWords, planCheckSeverityWords, type PlanCheckPoint } from "./plan-check-points.js";

/** Code's fixed line for a card with no particular reason to look at it: said on every plan card, so it is never drawn on the card's face. */
export const ALWAYS_LOOK = "It is a kind of decision that always gets a look first.";
/**
 * The detail groups Code serves that name what is wrong (`detailsOfItem` in Code's decisions/project.ts): "Why this needs a look" is the card's risk reasons, which for a plan whose own checks left
 * problems standing include "3 problems were found by Rovara's own checks and left standing."; "Open blockers" is a design review's blockers, one line each. Code sends only the COUNT of a plan's
 * standing problems (`planProblems`), not their titles, so a plan card lists that reason line and the "Plan check: N problems found" chip; titles would need Code to send them as a group.
 */
export const RISK_REASONS_TITLE = "Why this needs a look";
/** "The pull request is low risk." is how Code says there is no reason to look: it is the risk, not a reason, so it is never listed as one. */
const LOW_RISK_ONLY = /^the [a-z ]{2,40} is low risk\.?$/iu;
/** Whether a reason line says something to look at (not the fixed always-look line, and not "The pull request is low risk."). */
export const isRealReason = (line: string): boolean => line !== ALWAYS_LOOK && !LOW_RISK_ONLY.test(line.trim());
const PROBLEM_TITLES: ReadonlySet<string> = new Set([RISK_REASONS_TITLE, "Open blockers"]);
/** How many problems the card's face lists before it says "and N more". */
export const PROBLEMS_ON_FACE = 3;

/** The first group (of the given tab) that names problems, with the lines that are real reasons; undefined when there is none. */
export function problemGroup(details: readonly DecisionDetailGroup[], tab: DecisionDetailGroup["tab"], skipReasons: boolean): { title: string; lines: string[] } | undefined {
 for (const group of details) {
  if (group.tab !== tab || !PROBLEM_TITLES.has(group.title) || (skipReasons && group.title === RISK_REASONS_TITLE)) continue;
  const lines = group.lines.filter(isRealReason);
  if (lines.length > 0) return { title: group.title, lines };
 }
 return undefined;
}

/** The claim a Note line points at ("x (claim 2: the file ends with ...)"): the same sentence without that suffix, and without its closing full stop, is what two lines are compared by (G1204-62). */
const CLAIM_SUFFIX = /\s*\(claims?\s+[\w.,&\s-]*:.*\)\s*\.?\s*$/iu;
export const sentenceKey = (text: string): string => text.trim().replace(CLAIM_SUFFIX, "").replace(/[.\s]+$/u, "").trim();
const LABEL = /^(must fix|blocking|worth a look|note)\s*:\s*/iu;
const STRENGTH: Record<string, number> = { note: 1, "worth a look": 2, "must fix": 3, blocking: 3 };
/** A line without its label ("Note: x" and "Worth a look: x" are the same sentence), and how strong the label said it was (0 when it had none). */
const unlabelled = (line: string): { text: string; strength: number } => { const label = LABEL.exec(line.trim()); return { text: sentenceKey((label === null ? line : line.trim().slice(label[0].length)).trim()), strength: label === null ? 0 : STRENGTH[label[1]!.toLowerCase()] ?? 0 }; };
const pointStrength = (point: PlanCheckPoint): number => (planCheckSeverityWords(point.severity) === "Must fix" ? 3 : 2);
/**
 * The same sentence is said once: two plan-check points with the same text show one (the stronger label), and a reason line Code served that repeats a point ("Note: x" beside "Worth a look: x")
 * is dropped in favour of the point, unless the line's own label is the stronger one.
 */
export function distinctProblems(lines: readonly string[], points: readonly PlanCheckPoint[]): { lines: string[]; points: PlanCheckPoint[] } {
 const kept = new Map<string, PlanCheckPoint>();
 for (const point of points) { const key = sentenceKey(point.text), held = kept.get(key); if (held === undefined || pointStrength(point) > pointStrength(held)) kept.set(key, held === undefined ? point : { ...point, ...(point.claim === undefined && held.claim !== undefined ? { claim: held.claim } : {}) }); }
 // A point keeps the place its first copy had.
 const order = [...new Set(points.map(point => sentenceKey(point.text)))], distinct = order.map(key => kept.get(key)!);
 const strongest = new Map(distinct.map(point => [sentenceKey(point.text), pointStrength(point)] as const));
 const best = new Map<string, number>(), left: string[] = [];
 for (const line of lines) { const { text, strength } = unlabelled(line); if (strength > (best.get(text) ?? -1)) best.set(text, strength); }
 const placed = new Set<string>();
 for (const line of lines) {
  const { text, strength } = unlabelled(line), held = strongest.get(text);
  if (held !== undefined && strength <= held) continue;
  if (placed.has(text) || strength < (best.get(text) ?? 0)) continue;
  placed.add(text); left.push(line);
 }
 // A reason line with a stronger label than the point wins: the point of the same sentence is dropped.
 const lineText = new Map(left.map(line => [unlabelled(line).text, unlabelled(line).strength] as const));
 return { lines: left, points: distinct.filter(point => (lineText.get(sentenceKey(point.text)) ?? 0) <= pointStrength(point)) };
}

/**
 * The problems of a decision on the card itself: their one-line titles (three at most, then "and N more"), so the person sees what is wrong without opening the
 * evidence. The full list stays behind the card's details. `skipReasons`: the card already draws its risk reasons, so that group is not said twice.
 */
export function DecisionProblems({ details, tab, skipReasons = false, points = [] }: { details: readonly DecisionDetailGroup[]; tab: DecisionDetailGroup["tab"]; skipReasons?: boolean; /** The plan check's problems in plain words, when Code names them (`planCheckPoints`): they are listed under "Why this needs a look". */ points?: readonly PlanCheckPoint[] }) {
 const group = problemGroup(details, tab, skipReasons), once = distinctProblems(group?.lines ?? [], tab === undefined ? points : []), named = once.points;
 if (group === undefined && named.length === 0) return null;
 const lines = once.lines, shown = lines.slice(0, PROBLEMS_ON_FACE), more = lines.length - shown.length;
 // A decision card is drawn on pages with and without the design system's provider (the Home list has none), so the lines bring their own.
 return <MantineAppearance><div data-testid="decision-problems">
  <Text size="sm" fw={600}><VisibleText text={group?.title ?? RISK_REASONS_TITLE} /></Text>
  {shown.length > 0 && <List size="sm" spacing={2}>{shown.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>}
  {more > 0 && <Text size="sm" c="dimmed">{"and " + String(more) + " more"}</Text>}
  {named.length > 0 && <List size="sm" spacing={2} aria-label="Problems the plan check found" data-testid="plan-check-points">{named.map((point, index) => <List.Item key={index}><VisibleText text={planCheckPointWords(point)} />{point.claim !== undefined && <Text size="xs" c="dimmed">About: <VisibleText text={point.claim} /></Text>}</List.Item>)}</List>}
 </div></MantineAppearance>;
}
