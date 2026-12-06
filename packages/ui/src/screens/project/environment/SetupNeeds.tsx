// What a setup run's own output says is needed, said once as the page's next step (Batch 1205G, B4 and B5; one status line, one next action): the headline above names it, and this is the one button (or the one quiet
// sentence) under it. A project secret that is not set opens the secrets form with the name filled in; a service the project needs (a database) is a fact Rovara cannot act on, so it is a quiet detail, never a button for it.
// Mantine only.
import { Button, Group, Stack, Text } from "@mantine/core";
import { SECRET_WORDS } from "./ProjectSecrets.js";
import { RUN } from "./environment-text.js";
import type { SetupNeedsRead } from "./setup-output.js";

/** Whether the setup output names something the person has to do or know first (a secret still to add, or a service). */
export const needsAttention = (needs: SetupNeedsRead | undefined): boolean => needs !== undefined && (needs.secrets.length > 0 || needs.service);
export function SetupNeeds({ needs, canEdit, onAddSecret }: { needs: SetupNeedsRead; canEdit: boolean; onAddSecret: (name: string) => void }) {
 if (!needsAttention(needs)) return null;
 const first = needs.secrets[0];
 return <Stack gap={4} data-testid="setup-needs">
  {first !== undefined && <Group gap="sm" wrap="wrap" data-testid={`setup-needs-secret-${first}`}>
   {canEdit ? <Button onClick={() => { onAddSecret(first); }} data-testid={`setup-needs-add-${first}`}>{SECRET_WORDS.bannerAdd(first)}</Button> : <Text size="sm" c="dimmed">{SECRET_WORDS.bannerReader}</Text>}
  </Group>}
  {needs.service && <Text size="sm" c="dimmed" data-testid="setup-needs-service">{RUN.serviceDetail}</Text>}
 </Stack>;
}
