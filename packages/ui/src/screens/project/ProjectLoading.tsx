import { Flex, Group, Paper, Skeleton, Stack, Text, VisuallyHidden } from "@mantine/core";

/** How long the project page waits before it says what it is waiting for. */
export const PROJECT_WAITING_WORDS_MS = 3_000;
/** What the page is waiting for, said plainly once the wait is noticeable. */
export const PROJECT_WAITING_WORDS = "Still loading. Rovara is checking your access to this project and reading its repositories and your running tasks.";

/** The project page's shape (title, tabs, tasks, setup) drawn empty while the first read is on its way, so the page does not jump when it fills in. */
export function ProjectLoading({ waitingFor }: { waitingFor: boolean }) {
 return <section aria-busy="true">
  <Stack gap="lg" role="progressbar" aria-label="Loading the project" data-testid="project-loading">
   <VisuallyHidden component="h1">Project</VisuallyHidden><VisuallyHidden>Loading the project</VisuallyHidden>
   <Group gap="md" wrap="nowrap" align="flex-start">
    <Skeleton height={46} width={46} radius="md" />
    <Stack gap="xs" flex={1}><Skeleton height={26} width="40%" /><Skeleton height={14} width="25%" /></Stack>
   </Group>
   <Group gap="md">{[0, 1, 2, 3, 4].map(index => <Skeleton key={index} height={22} width={86} />)}</Group>
   <Flex direction="row" wrap="wrap" gap="lg" align="stretch">
    <Stack gap="lg" flex="3 1 20rem" miw={0}>
     <Paper withBorder p="lg"><Stack gap="sm"><Skeleton height={16} width="30%" /><Skeleton height={72} /><Skeleton height={32} width={90} /></Stack></Paper>
     <Paper withBorder p="lg"><Stack gap="sm"><Skeleton height={16} width="35%" /><Skeleton height={40} /></Stack></Paper>
    </Stack>
    <Stack gap="lg" flex="2 1 14rem" miw={0}>
     <Paper withBorder p="lg"><Stack gap="sm"><Skeleton height={16} width="45%" /><Skeleton height={14} /><Skeleton height={14} width="80%" /></Stack></Paper>
    </Stack>
   </Flex>
  </Stack>
  {waitingFor && <Text size="sm" c="dimmed" role="status" mt="md">{PROJECT_WAITING_WORDS}</Text>}
 </section>;
}
