// JOURNEY-CLOUD 1213 (integration check, issue 3): the fakes of outside services that wait for a person to approve them. Code (FAKES-PROD) lists each as a decision card of kind `approve_fixture_set`, and lists it only for the people who may decide
// it (a company owner or admin, or the project's administrator). Today reads task rows only, and the Inbox that listed decision cards is folded into it, so without this section no screen draws the card. It is the page's own card
// (`DecisionCard`, through `DecisionList`), nothing new: Approve and Not now go through the decision routes Code serves for the kind.
import { Text } from "@mantine/core";
import { useDecisions } from "../../api/decisions.js";
import { DecisionList } from "../home/NeedsYou.js";
import { useNav } from "../account/use-nav.js";

export const FAKES_WORDS = { title: "Fakes waiting for you", note: "Rovara drafted these answers for outside services your tasks call. Tasks use them in place of the real service once you approve them." } as const;

/**
 * Who may approve a fake is Code's call: Code's list of decisions holds a fake only for a person who may decide it (a company owner or admin, or the administrator of that project). The list is a heavy read, so it is asked only of a person Code's own
 * nav marks as one of those: a company owner or admin, or a maintainer of any project (`projects[].myRole`, the project's administrator). What the list holds is then drawn as sent; nothing here decides whether a fake is shown.
 */
const mayDecideFakes = (nav: ReturnType<typeof useNav>): boolean => nav !== undefined && (nav.me.orgRole === "owner" || nav.me.orgRole === "admin" || nav.projects.some(project => project.myRole === "maintainer"));

export function FakesWaiting() {
 const nav = useNav();
 return mayDecideFakes(nav) ? <FakesList /> : null;
}

function FakesList() {
 const decisions = useDecisions();
 const waiting = (decisions.data ?? []).filter(decision => decision.card.kind === "approve_fixture_set" && decision.card.status === "pending");
 if (waiting.length === 0) return null;
 return <section aria-labelledby="today-fakes" data-testid="today-fakes">
  <Text component="h2" id="today-fakes" m={0} mb={4} fz="md" fw={600}>{FAKES_WORDS.title} <Text span c="dimmed" fw={400}>{waiting.length}</Text></Text>
  <Text size="sm" c="dimmed" mb="xs">{FAKES_WORDS.note}</Text>
  <DecisionList decisions={waiting} label={FAKES_WORDS.title} />
 </section>;
}
