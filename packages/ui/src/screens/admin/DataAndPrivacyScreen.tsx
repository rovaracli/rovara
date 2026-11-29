import { Text } from "@mantine/core";
import { PageHeader } from "../../design/PageHeader.js";
import { KnowledgeStays } from "./settings/KnowledgeStays.js";
import { OutboundAddresses } from "./settings/OutboundAddresses.js";
/** Data and privacy: the two data settings that were inside Company settings. Retention, staff access, export and deletion controls are not built yet and are not drawn. */
export function DataAndPrivacyScreen() {
 return <section><PageHeader focusOnMount title="Data and privacy" description="What Rovara keeps, for how long, and who at Rovara can see it." />
  <KnowledgeStays /><OutboundAddresses />
  <Text c="dimmed" mt="md">Retention, Rovara staff access, export and deletion controls are coming in a later update.</Text></section>;
}
