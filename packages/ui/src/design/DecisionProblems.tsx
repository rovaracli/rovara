import { List, Text } from "@mantine/core";
import type { DecisionDetailGroup } from "@agentx/contracts/web";
import { MantineAppearance } from "./MantineAppearance.js";
import { VisibleText } from "./VisibleText.js";

/** Code's fixed line for a card with no particular reason to look at it: said on every plan card, so it is never drawn on the card's face. */
const ALWAYS_LOOK = "It is a kind of decision that always gets a look first.";
/**
 * The detail groups Code serves that name what is wrong (`detailsOfItem` in Code's decisions/project.ts): "Why this needs a look" is the card's risk reasons, which for a plan whose own checks left
 * problems standing include "3 problems were found by Rovara's own checks and left standing."; "Open blockers" is a design review's blockers, one line each. Code sends only the COUNT of a plan's
 * standing problems (`planProblems`), not their titles, so a plan card lists that reason line and the "Plan check: N problems found" chip; titles would need Code to send them as a group.
 */
export const RISK_REASONS_TITLE = "Why this needs a look";
const PROBLEM_TITLES: ReadonlySet<string> = new Set([RISK_REASONS_TITLE, "Open blockers"]);
/** How many problems the card's face lists before it says "and N more". */
export const PROBLEMS_ON_FACE = 3;

/** The first group (of the given tab) that names problems, with the lines that are real reasons; undefined when there is none. */
export function problemGroup(details: readonly DecisionDetailGroup[], tab: DecisionDetailGroup["tab"], skipReasons: boolean): { title: string; lines: string[] } | undefined {
 for (const group of details) {
  if (group.tab !== tab || !PROBLEM_TITLES.has(group.title) || (skipReasons && group.title === RISK_REASONS_TITLE)) continue;
  const lines = group.lines.filter(line => line !== ALWAYS_LOOK);
  if (lines.length > 0) return { title: group.title, lines };
 }
 return undefined;
}

/**
 * The problems of a decision on the card itself: their one-line titles (three at most, then "and N more"), so the person sees what is wrong without opening the
 * evidence. The full list stays behind the card's details. `skipReasons`: the card already draws its risk reasons, so that group is not said twice.
 */
export function DecisionProblems({ details, tab, skipReasons = false }: { details: readonly DecisionDetailGroup[]; tab: DecisionDetailGroup["tab"]; skipReasons?: boolean }) {
 const group = problemGroup(details, tab, skipReasons);
 if (group === undefined) return null;
 const shown = group.lines.slice(0, PROBLEMS_ON_FACE), more = group.lines.length - shown.length;
 // A decision card is drawn on pages with and without the design system's provider (the Home list has none), so the lines bring their own.
 return <MantineAppearance><div data-testid="decision-problems">
  <Text size="sm" fw={600}><VisibleText text={group.title} /></Text>
  <List size="sm" spacing={2}>{shown.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>
  {more > 0 && <Text size="sm" c="dimmed">{"and " + String(more) + " more"}</Text>}
 </div></MantineAppearance>;
}
