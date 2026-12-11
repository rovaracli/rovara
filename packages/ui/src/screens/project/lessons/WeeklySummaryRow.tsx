import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLessonsExtrasApi, useWeeklySummary } from "../../../api/lessons-extras.js";
import { learnedKey, type LessonMode } from "../../../api/learned.js";
import { lessonsOff, notServed } from "../../../api/learned.js";
import { ApiError } from "../../../api/errors.js";
import { Button } from "../../../design/Button.js";
import { WriteRegion } from "../write-freeze.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { MantineAppearance } from "../../../design/MantineAppearance.js";
import { Box, Group, Switch, Text } from "@mantine/core";

export function WeeklySummaryRow({ project, mode }: { project: string; mode: LessonMode }) {
 const read = useWeeklySummary(project), api = useLessonsExtrasApi(), query = useQueryClient(), [busy, setBusy] = useState(false), [error, setError] = useState("");
 if (read.isPending) return <Skeleton label="Loading the weekly summary setting" />;
 if (read.isError) {
  if (lessonsOff(read.error) || notServed(read.error) || (read.error instanceof ApiError && read.error.status === 403)) return null;
  return <section role="alert"><p>Couldn't load the weekly summary setting. Try again.</p><Button onClick={() => { void read.refetch(); }}>Try again</Button></section>;
 }
 const data = read.data;
 async function change(on: boolean) { setBusy(true);setError("");try { const result = await api.setSummary(project, on);if (result.kind !== "done") throw new Error();query.setQueryData([...learnedKey(project), "weekly-summary"], result.value);await query.invalidateQueries({ queryKey: learnedKey(project) }); } catch { setError("Couldn't save that. Reload to check where it stands."); } finally { setBusy(false); } }
 const sentence = data.on ? "Once a week, the people who decide this project's lessons get a short message: what is waiting, what expires soon, what is fading. Sent only when there is something to say." : "Nobody gets a weekly message. Suggestions still wait here.";
 // The state is said once, by the switch ("On" or "Off"), not again in the sentence (mocks 12-11 frame 08).
 return <MantineAppearance><Box data-testid="weekly-summary"><WriteRegion>
  <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
   <Box miw={0}><Text component="h3" fw={600} m={0}>Weekly lessons summary</Text><Text size="sm" c="dimmed">{sentence}</Text></Box>
   {data.canChange ? <Group gap="xs" wrap="nowrap"><Text size="sm" aria-hidden="true">{data.on ? "On" : "Off"}</Text><Switch aria-label="Weekly summary" checked={data.on} disabled={busy} onChange={event => { void change(event.currentTarget.checked); }} /></Group> : <Text size="sm" c="dimmed">{data.on ? "On" : "Off"}</Text>}
  </Group>
  {data.source === "pilot_default" ? <Text size="sm" c="dimmed" mt={4}>On by default for your company. Turn it off here for this project.</Text> : null}
  <Text size="sm" c="dimmed" mt={4}>Each person gets it in the chat they chose in their own notice settings.</Text>
  {mode === "off" && <Text size="sm" c="dimmed" mt={4}>Learning is off, so nothing is sent.</Text>}
  {!data.canChange && <Text size="sm" c="dimmed" mt={4}>Only a project maintainer, or a company owner or admin, can change this.</Text>}
  {error && <Text role="alert" size="sm" mt={4}>{error}</Text>}
 </WriteRegion></Box></MantineAppearance>;
}
