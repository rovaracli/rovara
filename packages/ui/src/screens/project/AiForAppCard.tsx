// "AI your app uses (for testing)" on the project's Settings tab (AI-SETTINGS-BUILD-1202): which AI providers this project's app can call, the last test, and a way into the one page that manages them.
// Same read as the page's row (Cloud's product-ai route). It says nothing when that read is not there (an older Cloud, or the person may not read it): no guess.
import { useMemo } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { productAiPath, readProductAi } from "../../api/admin-product-ai.js";
import { createApiClient } from "../../api/client.js";
import { useAppHost } from "../../host.js";
import { AI_PROVIDERS, connectedIds, providerName, providerStates, refusedIds } from "../admin/product-ai/providers.js";
import { when } from "../admin/product-ai/when.js";

export function AiForAppCard({ project, companyAdmin }: { project: string; companyAdmin: boolean }) {
  const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
  const read = useQuery({ queryKey: ["ai-for-app-card", project], queryFn: () => api.get(productAiPath(project), { parse: readProductAi }, undefined, { retry: "never" }), retry: false });
  if (read.data === undefined) return null;
  const states = providerStates(read.data), connected = connectedIds(states), refused = refusedIds(states);
  const tests = AI_PROVIDERS.flatMap(p => states[p.id].connected === true && states[p.id].test !== undefined ? [states[p.id].test!] : []);
  const latest = tests.length === 0 ? undefined : tests.reduce((a, b) => (b.at > a.at ? b : a));
  return <Paper component="section" withBorder p="md" radius="md" aria-label="AI your app uses (for testing)" data-testid="project-settings-ai-for-app">
    <Stack gap="xs">
      <Title order={2} size="h4">AI your app uses (for testing)</Title>
      <Text size="sm" data-testid="ai-for-app-line">{connected.length === 0 ? "No AI provider is connected yet." : `${String(connected.length)} connected: ${connected.map(providerName).join(", ")}.`}{latest === undefined ? "" : ` Last tested ${when(latest.at)}.`}</Text>
      {refused.length > 0 && <Text size="sm" c="red" role="status">Needs attention: {refused.map(providerName).join(" and ")} refused the connection.</Text>}
      <Text size="sm" c="dimmed">The AI your own app calls while Rovara runs or tests it. It is not the AI Rovara's agents use to do the work: that is set for the company under {companyAdmin ? <Link to="/app/admin/ai-spending">Connections › AI and spending</Link> : "Connections › AI and spending"}.</Text>
      <Group>{companyAdmin ? <Button component={Link} to={`/app/admin/product-ai?project=${encodeURIComponent(project)}&manage=1`} variant="default">Manage providers</Button>
        : <Text size="sm" c="dimmed">A company admin manages the providers.</Text>}</Group>
    </Stack>
  </Paper>;
}
