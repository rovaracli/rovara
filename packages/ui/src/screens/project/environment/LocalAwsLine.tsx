// GET READY LOCAL AWS (12-13): one line on the Setup tab about Rovara local AWS, the AWS emulator Get ready and a task's checks run an AWS repository's tests against (no AWS account): whether it is available, which engine,
// which of the project's AWS services it serves, and Code's own sentence. Everything is Code's (`localAws`); this draws nothing at all when Code serves none (an older Code, a failed read). Mantine only.
import { Badge, Group, Paper, Stack, Text } from "@mantine/core";
import { useLocalAws } from "../../../api/environment.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { LOCAL_AWS } from "./environment-text.js";

export function LocalAwsLine({ project }: { project: string }) {
 const read = useLocalAws(project), view = read.data?.localAws;
 if (view === undefined) return null;
 // A project whose files show no AWS service (served or not) has nothing to say about local AWS: the block is for AWS projects only (beta 12-14: it read "no AWS services it serves" on a Go project).
 if (view.services.length === 0 && view.notServed.length === 0) return null;
 const available = view.state === "available";
 return <Paper withBorder component="section" p="md" data-testid="local-aws" data-state={view.state} aria-label={LOCAL_AWS.label}>
  <Stack gap={4}>
   <Group gap="sm" wrap="wrap">
    <Text fw={600}>{LOCAL_AWS.label}</Text>
    <Badge color={available ? "green" : "gray"} variant="light" data-testid="local-aws-state">{LOCAL_AWS.state[view.state]}</Badge>
    {available && view.engine !== undefined && <Text size="sm" c="dimmed" data-testid="local-aws-engine"><VisibleText text={LOCAL_AWS.engine(view.engine)} /></Text>}
    {available && view.services.length > 0 && <Text size="sm" c="dimmed" data-testid="local-aws-services"><VisibleText text={LOCAL_AWS.services(view.services)} /></Text>}
   </Group>
   {view.words !== "" && <Text size="sm" c="dimmed" data-testid="local-aws-words"><VisibleText text={view.words} /></Text>}
  </Stack>
 </Paper>;
}
