import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TICKET_UPDATE_LEVEL_WORDS, TICKET_WRITE_ACCESS_WORDS, TicketUpdatesViewSchema, ticketUpdateLevelOf, type TicketUpdateLevel } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { createApiClient } from "../../api/client.js";
import { Box, Fieldset, Radio, Stack, Text, Title } from "@mantine/core";
import { Button } from "../../design/Button.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";

const reader = { parse: (value: unknown) => TicketUpdatesViewSchema.parse(value) };

/**
 * What Rovara writes on the Linear issue, as three choices in one list (mocks 12-11 frame 08). "Nothing" is the old Post comments switch turned off; the other two are the contract's
 * levels `status_only` and `full`. The two middle levels (`decisions`, `plan_decisions`) are not offered any more, but a project that is saved on one of them still shows it, so a saved setting is never hidden.
 */
export type LinearChoice = "nothing" | "short" | "decisions" | "plan_decisions" | "full";
const CHOICE_WORDS: Readonly<Record<LinearChoice, { title: string; text: string }>> = {
 nothing: { title: "Nothing", text: "No comments on the issue." },
 short: { title: "Short updates", text: "A short comment when Rovara starts, when the plan is ready, when the pull request opens and when it finishes." },
 decisions: { title: "Decisions", text: TICKET_UPDATE_LEVEL_WORDS.decisions },
 plan_decisions: { title: "Plan and decisions", text: TICKET_UPDATE_LEVEL_WORDS.plan_decisions },
 full: { title: "Full updates", text: "Everything in short updates, plus a summary of the plan, each question with its answer and each approval." },
};
export const choiceOf = (settings: { comments: boolean; level?: TicketUpdateLevel | undefined }): LinearChoice => {
 if (!settings.comments) return "nothing";
 const level = ticketUpdateLevelOf(settings);
 return level === "status_only" ? "short" : level;
};
/** The choice as the settings it saves: Nothing turns comments off and keeps the level; the others turn comments on at their level. */
export const settingsOf = <T extends { comments: boolean; level?: TicketUpdateLevel | undefined }>(settings: T, choice: LinearChoice): T => choice === "nothing" ? { ...settings, comments: false } : { ...settings, comments: true, level: choice === "short" ? "status_only" : choice };

/** Mantine controls need the provider; the project page has it, and a section mounted alone (a test, a later page) gets its own. */
export function TicketUpdatesSettings(props: { project: string }) { return <MantineAppearance><TicketUpdatesView {...props} /></MantineAppearance>; }
function TicketUpdatesView({ project }: { project: string }) {
 const host = useAppHost(), api = createApiClient(host), query = useQueryClient(), key = ["ticket-updates", project];
 const read = useQuery({ queryKey: key, queryFn: () => api.get(`/v1/app/projects/${encodeURIComponent(project)}/intake/updates`, reader), retry: false });
 const [picked, setPicked] = useState<LinearChoice>(), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [saved, setSaved] = useState(false);
 if (read.isPending) return <p role="status">Loading Linear sharing settings…</p>;
 if (read.isError || read.data === undefined) return <Stack component="section" gap="sm" aria-label="Linear sharing"><Title order={3} size="h4">What Rovara writes on the Linear issue</Title><p role="alert">Couldn't load the ticket sharing settings. Try again.</p><Button onClick={() => { void read.refetch(); }}>Try again</Button></Stack>;
 const view = read.data, saved_ = choiceOf(view.settings), current = picked ?? saved_;
 // Three choices, and the saved one too when it is an older middle level.
 const offered: LinearChoice[] = saved_ === "decisions" || saved_ === "plan_decisions" ? ["nothing", "short", saved_, "full"] : ["nothing", "short", "full"];
 async function save() {
  setBusy(true);setError(undefined);setSaved(false);
  try {
   await api.sendAnswer("PUT", `/v1/app/projects/${encodeURIComponent(project)}/intake/updates`, { requestId: globalThis.crypto.randomUUID(), settings: settingsOf(view.settings, current) }, reader, { retry: "never" });
   setPicked(undefined);setSaved(true);await query.invalidateQueries({ queryKey: key });
  } catch (e) { setError(e instanceof Error ? e.message : "Couldn't save the ticket sharing settings."); }
  finally { setBusy(false); }
 }
 return <Stack component="section" gap="sm" aria-label="Linear sharing" data-testid="ticket-updates-settings">
  <Title order={3} size="h4" fw={600}>What Rovara writes on the Linear issue</Title>
  <Text size="sm" c="dimmed">Linear comments are visible to everyone who can see the ticket.</Text>
  {view.access.filter(access => access.state === "needs_write_access").map(access => <Text key={access.tracker} size="sm" c="dimmed">{TICKET_WRITE_ACCESS_WORDS[access.tracker]}</Text>)}
  {!view.canEdit && <Text size="sm" c="dimmed">Only company owners and admins, or this project's admins, can change these settings.</Text>}
  <Fieldset legend="What Rovara writes on Linear tickets" variant="unstyled" p={0} disabled={!view.canEdit || busy} styles={{ legend: { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", padding: 0 } }}>
   <Radio.Group name={`ticket-update-level-${project}`} value={current} onChange={value => { setPicked(value);setSaved(false); }}>
    {/* One list, every row the full width of it, so the three choices line up. */}
    <Box style={{ border: "1px solid var(--rv-border)", borderRadius: "var(--mantine-radius-md)", overflow: "hidden" }} data-testid="ticket-updates-list">
     {offered.map((choice, index) => <Box key={choice} px="md" py="sm" style={{ borderTop: index === 0 ? undefined : "1px solid var(--rv-border)" }} {...(current === choice ? { bg: "var(--rv-accent-soft)" } : {})}>
      <Radio value={choice} label={CHOICE_WORDS[choice].title} description={CHOICE_WORDS[choice].text} styles={{ label: { fontWeight: 600 }, description: { overflowWrap: "anywhere" } }} />
     </Box>)}
    </Box>
   </Radio.Group>
  </Fieldset>
  {view.canEdit && <div><Button variant="primary" busy={busy} disabled={current === saved_} onClick={() => { void save(); }}>Save sharing settings</Button></div>}
  {saved && <p role="status">Linear sharing settings saved.</p>}
  {error !== undefined && <p role="alert">{error}</p>}
  <Text size="sm" c="dimmed">Tasks only their owner can see always stay at status-only on Linear.</Text>
 </Stack>;
}
