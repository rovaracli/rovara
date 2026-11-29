// The project's Environment tab (ENV-UI PR1, replaces the Setup tab): a sentence, then one row per repository with its status, and each saved install script one press away. Everything Code says about a repository is shown as
// Code wrote it. It draws only what Code serves today: no readiness words, builds or Get ready yet. Mantine only.
import { useState } from "react";
import { Link } from "react-router";
import { Alert, Button, Drawer, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { useEnvironment } from "../../../api/environment.js";
import { isAccessEnded, servedReadState } from "../../../api/served-read.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { NotFound } from "../../../shell/NotFound.js";
import { InstallEditor } from "./InstallEditor.js";
import { RepoTable } from "./RepoTable.js";
import { WORDS, headline } from "./environment-text.js";

const clock = (at: number) => new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(at));
export function EnvironmentTab({ project, canEdit, canStartWork }: { project: string; canEdit: boolean; canStartWork: boolean }) {
 const read = useEnvironment(project), query = useQueryClient(), [open, setOpen] = useState<string>(), [saved, setSaved] = useState<string>();
 const { data, staleSince } = servedReadState(read);
 if (read.isPending) return <Skeleton label={WORDS.loading} />;
 if (data === undefined) {
  if (read.isError && isAccessEnded(read.error)) return <NotFound />;
  return <Alert color="red" role="alert" data-testid="environment-failed"><Group justify="space-between"><Text size="sm">{WORDS.readFailed}</Text><Button size="xs" variant="default" onClick={() => { void read.refetch(); }}>{WORDS.retry}</Button></Group></Alert>;
 }
 const stale = staleSince !== undefined, saves = data.repos.filter(repo => repo.state === "set_up").length, repo = data.repos.find(one => one.repo === open);
 const reread = () => { void query.invalidateQueries({ queryKey: ["project", project, "overview"] });void read.refetch(); };
 return <Paper withBorder component="section" p="lg" data-testid="environment-tab" aria-label={WORDS.title}>
  <Stack gap="md">
   <Group justify="space-between" align="flex-start" wrap="wrap">
    <Stack gap={4}>
     <Title order={2}>{WORDS.title}</Title>
     <Text data-testid="environment-headline">{headline(saves, data.repos.length)}</Text>
     <Text size="sm" c="dimmed">{WORDS.sub}</Text>
    </Stack>
    {canStartWork && <Button component={Link} to={`/app/projects/${encodeURIComponent(project)}#start-work`} variant="default" data-testid="environment-start">{WORDS.startTask}</Button>}
   </Group>
   {stale && <Text size="sm" c="dimmed" role="status" data-testid="environment-stale">{WORDS.reconnecting(clock(staleSince))}</Text>}
   {saved !== undefined && <Text size="sm" role="status" data-testid="environment-saved">{saved}</Text>}
   <RepoTable repos={data.repos} canEdit={canEdit} disabled={stale} onOpen={name => { setSaved(undefined);setOpen(name); }} />
  </Stack>
  <Drawer opened={repo !== undefined} onClose={() => { setOpen(undefined); }} position="right" size="lg" closeButtonProps={{ "aria-label": WORDS.cancel }} title={repo === undefined ? "" : WORDS.drawerTitle(repo.repo)}>
   {repo !== undefined && <InstallEditor key={repo.repo} project={project} repo={repo} canEdit={canEdit} disabled={stale}
    onSaved={revision => { setSaved(WORDS.saved(repo.repo, revision));setOpen(undefined); }} onChanged={reread} />}
  </Drawer>
 </Paper>;
}
