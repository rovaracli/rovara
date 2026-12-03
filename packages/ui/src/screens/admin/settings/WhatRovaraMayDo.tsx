// "What Rovara may do" on Admin, Settings (owner 2026-12-03): the company's maximum autonomy, in plain words. A company owner or admin changes it; anyone else who can open the page sees the level read-only.
// Code decides who may change it (the server refuses everyone else) and writes the audit entry with the change. This card never invents a level: the three are Code's, with what Rovara does at each.
import { useRef, useState } from "react";
import { Alert, Badge, Button, Card, Group, Radio, Stack, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MAY_DO_LEVELS, MAY_DO_UNAVAILABLE, mayDoAbsent, mayDoKey, mayDoWords, useAgentGuardrailsApi, type AutonomyLevel, type MayDoRead } from "../../../api/agent-guardrails.js";
import { ApiError } from "../../../api/errors.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useAdminContext } from "../AdminLayout.js";

const levelOf = (value: AutonomyLevel) => MAY_DO_LEVELS.find(level => level.value === value)!;

function Levels({ value, onChange, readOnly }: { value: AutonomyLevel; onChange?: (next: AutonomyLevel) => void; readOnly: boolean }) {
 return <Radio.Group label="The most Rovara may do on its own" value={value} onChange={next => { const found = MAY_DO_LEVELS.find(level => level.value === next); if (found !== undefined && onChange !== undefined) onChange(found.value); }}>
  <Stack gap="xs" mt="xs">{MAY_DO_LEVELS.map(level => <Radio.Card key={level.value} value={level.value} p="sm" radius="md" data-testid={`may-do-${level.value}`} aria-label={level.label} {...(readOnly ? { style: { cursor: "default" } } : {})}>
   <Group wrap="nowrap" align="flex-start" gap="sm"><Radio.Indicator mt={2} disabled={readOnly} />
    <div><Text fw={600} size="sm">{level.label}</Text><Text size="sm">{level.words}</Text><Text size="sm" c="dimmed">{level.more}</Text></div>
   </Group>
  </Radio.Card>)}</Stack>
 </Radio.Group>;
}

type Notice = { ok: boolean; text: string };
/** The notice lives in the card, not here: a saved or re-read setting gives the editor a new key, and what happened must outlive that. */
function Editor({ line, onSaved, onNotice }: { line: MayDoRead; onSaved: (next: MayDoRead) => void; onNotice: (notice: Notice | undefined) => void }) {
 const api = useAgentGuardrailsApi(), query = useQueryClient();
 const [picked, setPicked] = useState<AutonomyLevel>(line.maxAutonomy), [busy, setBusy] = useState(false);
 const requestId = useRef<string | undefined>(undefined), sending = useRef(false);
 async function save() {
  if (sending.current || picked === line.maxAutonomy) return;
  sending.current = true; setBusy(true); onNotice(undefined);
  const id = requestId.current ?? crypto.randomUUID();
  requestId.current = id;
  try {
   onSaved(await api.change({ requestId: id, expectedRevision: line.revision, maxAutonomy: picked }));
   requestId.current = undefined; onNotice({ ok: true, text: "Saved. Rovara follows this from now on." });
  } catch (caught) {
   // A stale or refused change is settled (a new press is a new request); an outcome that is not known keeps its id, so a second press cannot apply it twice.
   if (caught instanceof ApiError && ((caught.status >= 400 && caught.status < 500) || caught.code === "CHANGE_STALE")) requestId.current = undefined;
   onNotice({ ok: false, text: mayDoWords(caught) });
   if (caught instanceof ApiError && caught.code === "CHANGE_STALE") void query.invalidateQueries({ queryKey: mayDoKey([]) });
  } finally { sending.current = false; setBusy(false); }
 }
 return <Stack gap="sm">
  <Levels value={picked} onChange={next => { setPicked(next); onNotice(undefined); }} readOnly={false} />
  <Group><Button loading={busy} disabled={picked === line.maxAutonomy} onClick={() => { void save(); }}>Save</Button><Button variant="default" disabled={busy || picked === line.maxAutonomy} onClick={() => { setPicked(line.maxAutonomy); onNotice(undefined); }}>Cancel</Button></Group>
 </Stack>;
}

/** The card. The read is Code's, as the signed-in person; the page decides who sees it, and the server decides who may change it. */
export function WhatRovaraMayDo() {
 const { orgId, developerId, role } = useAdminContext();
 const api = useAgentGuardrailsApi(), query = useQueryClient();
 const key = mayDoKey([orgId, developerId, role]);
 const [notice, setNotice] = useState<Notice>();
 const read = useQuery({ queryKey: key, queryFn: () => api.read(), retry: false, gcTime: 0, refetchOnWindowFocus: false });
 const frame = (children: React.ReactNode) => <Card id="what-rovara-may-do" component="section" withBorder padding="md" mt="lg" data-testid="what-rovara-may-do" aria-labelledby="what-rovara-may-do-title">
  <Stack gap="sm"><Title order={2} size="h3" id="what-rovara-may-do-title">What Rovara may do</Title>
   <Text size="sm">How much Rovara does on its own for every project in the company. Rovara never does more than this, whatever a project or agent says.</Text>{children}</Stack></Card>;
 if (read.isPending) return frame(<Text c="dimmed">Checking what Rovara may do…</Text>);
 if (read.isError) return frame(mayDoAbsent(read.error) ? <Text data-testid="may-do-absent">{mayDoWords(read.error)}</Text>
  : <><Text role="alert" data-testid="may-do-unreadable">{MAY_DO_UNAVAILABLE} Until it can be read, Rovara asks before it acts on its own.</Text><Group><Button variant="default" onClick={() => { void read.refetch(); }}>Try again</Button></Group></>);
 const line = read.data;
 const level = levelOf(line.maxAutonomy);
 return frame(<>
  <Group gap="xs"><Text size="sm">Now:</Text><Badge variant="light" data-testid="may-do-now">{level.label}</Badge>{line.revision === 0 && <Text size="sm" c="dimmed">Not chosen yet, so this is what Rovara starts with.</Text>}</Group>
  {notice !== undefined && (notice.ok ? <Alert color="green" role="status" data-testid="may-do-said"><VisibleText text={notice.text} /></Alert> : <Alert color="red" role="alert" data-testid="may-do-error"><VisibleText text={notice.text} /></Alert>)}
  {line.canChange ? <Editor key={`${String(line.revision)}:${line.maxAutonomy}`} line={line} onSaved={next => { query.setQueryData(key, next); }} onNotice={setNotice} />
   : <><Levels value={line.maxAutonomy} readOnly /><Text size="sm" c="dimmed" data-testid="may-do-readonly">Only a company owner or admin can change this.</Text></>}
 </>);
}
