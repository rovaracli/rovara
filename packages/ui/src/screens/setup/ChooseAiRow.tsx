// AI-ALLOWANCE 1214 (owner decisions 12-14, item 3): choosing the AI provider is a visible step of company setup, and it NEVER blocks the first task: the row is not one of the checklist rows that count toward
// progress, and nothing here holds a start. Two choices: "Connect your own AI" (recommended: Anthropic, OpenAI, OpenRouter or your own Bedrock, through Admin > Models and spending > Connect company AI) and
// "Start with Rovara AI" (with the company's one-time allowance). Done once the company runs on its own AI; picking Rovara AI keeps the row as a to-do: connect your own AI before the allowance runs out.
// Shown to owners and admins only (the AI choice is theirs), and only to a company that has an allowance (a company made before it keeps its setup as it was).
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { createApiClient } from "../../api/client.js";
import { AGENT_AI_PATH, readAgentAi, type AgentAiRead } from "../../api/admin-agent-ai.js";
import { AI_ALLOWANCE_PATH, CONNECT_OWN_AI_LABEL, CONNECT_OWN_AI_PATH, allowanceDollars, allowanceSetupLine, readAllowance, type AllowanceRead } from "../../api/ai-allowance.js";
import { ALLOWANCE_QUERY_KEY } from "../../shell/AllowanceBanner.js";
import { Button as MantineButton, Group, Stack, Text } from "@mantine/core";
import { StatusPill } from "../../design/StatusDot.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";

export const CHOOSE_AI_TITLE = "Choose your AI";
/** Whether the company runs its agents on its own AI: a saved own source, or an own key the default keeps. */
export function ownAiConnected(agent: AgentAiRead): boolean {
 const served = agent.source ?? agent.effectiveSource;
 return served !== null && served !== "rovara";
}

/** The row for one pair of reads (drawn without fetching: tests share it). `rovaraPicked`: the person chose to start with Rovara AI on this page. */
export function ChooseAiRowView({ allowance, agent, rovaraPicked, onPickRovara }: { allowance: AllowanceRead; agent: AgentAiRead | undefined; rovaraPicked: boolean; onPickRovara: () => void }) {
 if (allowance.state !== "set") return null;
 const done = agent !== undefined && ownAiConnected(agent);
 const total = allowance.allowanceUsdMicros === undefined ? undefined : allowanceDollars(allowance.allowanceUsdMicros);
 const rovaraLabel = `Start with Rovara AI${total === undefined ? "" : ` (${total} included)`}`;
 const onRovara = rovaraPicked || (agent !== undefined && !done);
 // Its own Mantine appearance, as the sidebar has: the checklist is drawn on pages outside the migrated areas too.
 return <MantineAppearance><li data-testid="checklist-row-chooseAi" data-state={done ? "done" : "optional"}>
  <details open={!done}>
   <summary><Text span fw={600}>{CHOOSE_AI_TITLE}</Text> <StatusPill tone={done ? "ok" : "idle"} label={done ? "Done" : "To do"} /></summary>
   <Stack gap="xs" py="xs">
    {done ? <Text data-testid="choose-ai-done">Your agents use your company's own AI.</Text> : <>
     <Text>Pick the AI your agents use. You can start work either way; this never holds up your first task.</Text>
     <Group gap="sm">
      <MantineButton component={Link} to={CONNECT_OWN_AI_PATH} data-testid="choose-ai-own">{CONNECT_OWN_AI_LABEL} (recommended)</MantineButton>
      <MantineButton variant="default" data-testid="choose-ai-rovara" onClick={onPickRovara}>{rovaraLabel}</MantineButton>
     </Group>
     <Text size="sm" c="dimmed">Your own AI: Anthropic, OpenAI, OpenRouter or your own Bedrock. Your provider bills you directly.</Text>
     {onRovara && <Text data-testid="choose-ai-todo">{allowanceSetupLine(allowance, true)}</Text>}
    </>}
   </Stack>
  </details>
 </li></MantineAppearance>;
}

export function ChooseAiRow() {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 const [rovaraPicked, setRovaraPicked] = useState(false);
 const allowance = useQuery({ queryKey: ALLOWANCE_QUERY_KEY, queryFn: () => api.get(AI_ALLOWANCE_PATH, { parse: readAllowance }), retry: false, staleTime: 60_000 });
 const agent = useQuery({ queryKey: ["setup", "agent-ai"], queryFn: () => api.get(AGENT_AI_PATH, { parse: readAgentAi }), retry: false });
 return allowance.data === undefined ? null : <ChooseAiRowView allowance={allowance.data} agent={agent.data} rovaraPicked={rovaraPicked} onPickRovara={() => setRovaraPicked(true)} />;
}
