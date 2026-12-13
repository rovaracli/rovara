// JOURNEY-CLOUD 1213 (integration check, issue 3): the fakes of outside services that wait for a person to approve them. Code (FAKES-PROD) lists each as a decision card of kind `approve_fixture_set`, only for people who may decide it (a
// company owner or admin, or the project's administrator). Today reads task rows only, and the Inbox that listed decision cards is folded into it, so without this section no screen draws the card. It is the page's own card
// (`DecisionCard`, through `DecisionList`), nothing new: Approve and Not now go through the decision routes Code serves for the kind.
import { Text } from "@mantine/core";
import { useDecisions } from "../../api/decisions.js";
import { DecisionList } from "../home/NeedsYou.js";
import { useNav } from "../account/use-nav.js";

export const FAKES_WORDS = { title: "Fakes waiting for you", note: "Rovara drafted these answers for outside services your tasks call. Tasks use them in place of the real service once you approve them." } as const;

/** Only a company owner or admin is asked: the decision list is a heavy read, and Code lists a fake for the people who may decide it (a company owner or admin, or the project's administrator, who finds it on the plan card of their task). */
export function FakesWaiting() {
 const nav = useNav();
 return nav?.me.orgRole === "owner" || nav?.me.orgRole === "admin" ? <FakesList /> : null;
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
