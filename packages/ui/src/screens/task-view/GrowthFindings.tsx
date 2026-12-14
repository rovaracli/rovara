// BETA 12-14 (C-3): the stop where a grown change's higher-level reviews found problems ("The standard reviews found problems to fix") lists what they found, read-only, in the card's left column. Code sends `growthFindings` (the
// level, how many must be fixed and the words kept of each); the page never counts or words a finding of its own. There is no Fix or Accept choice here: the reviews of a grown change have no accept move, so the way on is to ask for
// changes (a new version is reviewed afresh) or close, which the card's buttons already say. A version reviewed before the words were kept has a count and no items: the count is shown with one sentence that says so.
import { Stack, Text } from "@mantine/core";
import type { OneTaskView } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { FindingsList, splitWhere, type Finding } from "./findings-list.js";
import { GROWTH_FINDINGS_WORDS } from "./side-panel-words.js";

/** The growth findings of a view that carries them (the stop where the reviews found problems); undefined at every other state and for a Code that sends none. */
export function growthFindingsOf(view: OneTaskView): NonNullable<OneTaskView["growthFindings"]> | undefined {
 return view.wait?.code === "REVIEW_FINDINGS" && view.growthFindings !== undefined && (view.growthFindings.mustFix > 0 || view.growthFindings.items.length > 0) ? view.growthFindings : undefined;
}

export function GrowthFindings({ found }: { found: NonNullable<OneTaskView["growthFindings"]> }) {
 const findings: Finding[] = found.items.map((item, at) => ({ id: `growth-${String(at)}`, review: item.review, ...splitWhere(item.text) }));
 const count = Math.max(found.mustFix, found.items.length), hidden = count - found.items.length;
 return <Stack gap={10} data-testid="growth-findings">
  <Text component="h3" size="sm" fw={600} data-testid="growth-findings-title"><VisibleText text={GROWTH_FINDINGS_WORDS.title(count, found.level)} /></Text>
  {findings.length > 0 && <FindingsList findings={findings} />}
  {findings.length === 0 && <Text size="sm" c="dimmed" data-testid="growth-findings-unkept">{GROWTH_FINDINGS_WORDS.unkept}</Text>}
  {findings.length > 0 && hidden > 0 && <Text size="xs" c="dimmed" data-testid="growth-findings-more">{GROWTH_FINDINGS_WORDS.more(hidden)}</Text>}
  <Text size="xs" c="dimmed" data-testid="growth-findings-way-on">{GROWTH_FINDINGS_WORDS.wayOn}</Text>
 </Stack>;
}
