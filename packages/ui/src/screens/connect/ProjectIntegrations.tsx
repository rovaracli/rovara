// Guided onboarding PR 11 (DEC 254k): Project settings, Slack channel and Linear team: add, change or remove at any time. Slack's or Linear's return to this
// page (`slack=` / `linear=`, one fixed word) shows its outcome here.
import { useSearchParams } from "react-router";
import { Group, Text } from "@mantine/core";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { SlackChannelRow } from "./SlackChannelRow.js";
import { LinearTeamRow } from "./LinearTeamRow.js";
import { SlackConnectResult } from "./SlackConnect.js";
import { LinearConnectResult } from "./LinearConnect.js";

export function ProjectIntegrations({ project, canEdit }: { project: string; canEdit: boolean }) {
 const [params] = useSearchParams();
 return <section className="rv-connect-settings" aria-label="Slack and Linear" data-testid="project-integrations">
  {/* The page's section heading is "Where tasks can start" (ProjectSettingsTab); this is its rows. Rovara web is always on, so it has no switch. */}
  <MantineAppearance><Group justify="space-between" align="center" pb="sm" data-testid="project-web-row"><div><Text fw={600}>Rovara web</Text><Text size="sm" c="dimmed">Always on.</Text></div><Text size="sm" c="dimmed">On</Text></Group></MantineAppearance>
  <SlackConnectResult outcome={params.get("slack") ?? ""} />
  <LinearConnectResult outcome={params.get("linear") ?? ""} />
  <SlackChannelRow project={project} mode="settings" canEdit={canEdit} />
  <LinearTeamRow project={project} mode="settings" canEdit={canEdit} />
 </section>;
}
