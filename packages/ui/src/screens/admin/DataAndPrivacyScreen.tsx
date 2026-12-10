import { PageHeader } from "../../design/PageHeader.js";
import { KnowledgeStays } from "./settings/KnowledgeStays.js";
import { OutboundAddresses } from "./settings/OutboundAddresses.js";
/** Data and privacy (a tab of Policy, one-plan C.9): the data settings that apply today. Controls that are not built are not mentioned (C.2 rule 8). */
export function DataAndPrivacyScreen() {
 return <section><PageHeader focusOnMount title="Data and privacy" description="Where your team's knowledge may be read, and the addresses Rovara's work may reach." />
  <KnowledgeStays /><OutboundAddresses /></section>;
}
