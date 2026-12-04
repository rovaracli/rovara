import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TICKET_UPDATE_LEVELS, TICKET_UPDATE_LEVEL_WORDS, TICKET_WRITE_ACCESS_WORDS, TicketUpdatesViewSchema, ticketUpdateLevelOf, type TicketUpdateLevel } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { createApiClient } from "../../api/client.js";
import { Checkbox, Fieldset, Flex, Paper, Radio, Stack, Text, Title } from "@mantine/core";
import { Button } from "../../design/Button.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";

const reader = { parse: (value: unknown) => TicketUpdatesViewSchema.parse(value) };
const labels: Record<TicketUpdateLevel, string> = { status_only: "Status only", decisions: "Decisions", plan_decisions: "Plan + decisions", full: "Full" };

/** Mantine controls need the provider; the project page has it, and a section mounted alone (a test, a later page) gets its own. */
export function TicketUpdatesSettings(props: { project: string }) { return <MantineAppearance><TicketUpdatesView {...props} /></MantineAppearance>; }
function TicketUpdatesView({ project }: { project: string }) {
 const host = useAppHost(), api = createApiClient(host), query = useQueryClient(), key = ["ticket-updates", project];
 const read = useQuery({ queryKey: key, queryFn: () => api.get(`/v1/app/projects/${encodeURIComponent(project)}/intake/updates`, reader), retry: false });
 const [level, setLevel] = useState<TicketUpdateLevel>(), [comments, setComments] = useState<boolean>(), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [saved, setSaved] = useState(false);
 if (read.isPending) return <p role="status">Loading Linear sharing settings…</p>;
 if (read.isError || read.data === undefined) return <Stack component="section" gap="sm" aria-label="Linear sharing"><Title order={2} size="h3">Linear sharing</Title><p role="alert">Couldn't load the ticket sharing settings. Try again.</p><Button onClick={() => { void read.refetch(); }}>Try again</Button></Stack>;
 const view = read.data, currentLevel = level ?? ticketUpdateLevelOf(view.settings), currentComments = comments ?? view.settings.comments;
 async function save() {
  setBusy(true);setError(undefined);setSaved(false);
  try {
   await api.sendAnswer("PUT", `/v1/app/projects/${encodeURIComponent(project)}/intake/updates`, { requestId: globalThis.crypto.randomUUID(), settings: { ...view.settings, comments: currentComments, level: currentLevel } }, reader, { retry: "never" });
   setLevel(undefined);setComments(undefined);setSaved(true);await query.invalidateQueries({ queryKey: key });
  } catch (e) { setError(e instanceof Error ? e.message : "Couldn't save the ticket sharing settings."); }
  finally { setBusy(false); }
 }
 const changed = currentLevel !== ticketUpdateLevelOf(view.settings) || currentComments !== view.settings.comments;
 return <Stack component="section" gap="sm" aria-label="Linear sharing" data-testid="ticket-updates-settings">
  <Title order={2} size="h3">Linear sharing</Title>
  <Text size="sm">Linear comments are visible to everyone who can see the ticket.</Text>
  {view.access.filter(access => access.state === "needs_write_access").map(access => <Text key={access.tracker} size="sm" c="dimmed">{TICKET_WRITE_ACCESS_WORDS[access.tracker]}</Text>)}
  {!view.canEdit && <Text size="sm" c="dimmed">Only company owners and admins, or this project's admins, can change these settings.</Text>}
  <Fieldset legend="What Rovara can write on Linear tickets" variant="unstyled" p={0} disabled={!view.canEdit || busy} styles={{ legend: { fontWeight: 600, paddingInline: 0, marginBottom: "var(--mantine-spacing-sm)" } }}>
   <Radio.Group name={`ticket-update-level-${project}`} value={currentLevel} onChange={value => { setLevel(value);setSaved(false); }}>
    {/* Not SimpleGrid: its responsive columns write a style tag by innerHTML, which Cloud's page policy (Trusted Types) blocks. Two to a row, all of one width. */}
    <Flex wrap="wrap" gap="sm">
     {TICKET_UPDATE_LEVELS.map(value => <Paper key={value} withBorder p="sm" radius="md" flex="1 1 calc(50% - var(--mantine-spacing-sm) / 2)" miw="14rem" {...(currentLevel === value ? { bg: "var(--rv-accent-soft)" } : {})}>
      <Radio value={value} label={labels[value]} description={TICKET_UPDATE_LEVEL_WORDS[value]} styles={{ label: { fontWeight: 600 }, description: { overflowWrap: "anywhere" } }} />
     </Paper>)}
    </Flex>
   </Radio.Group>
   <Checkbox mt="md" checked={currentComments} onChange={event => { setComments(event.currentTarget.checked);setSaved(false); }} label="Post comments" description="Turn this off to stop all ticket comments." styles={{ label: { fontWeight: 600 } }} />
  </Fieldset>
  {view.canEdit && <div><Button variant="primary" busy={busy} disabled={!changed} onClick={() => { void save(); }}>Save sharing settings</Button></div>}
  {saved && <p role="status">Linear sharing settings saved.</p>}
  {error !== undefined && <p role="alert">{error}</p>}
  <Text size="sm" c="dimmed">Tasks only their owner can see always stay at status-only on Linear.</Text>
 </Stack>;
}
