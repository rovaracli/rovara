// The company's default task limit (owner decisions 2026-12-06, "task ceiling"), on Spending limits. Every task starts with a flat limit: the project's own, else this default, else $10. "Keep going" adds half of it
// (at least $5); the task's owner may take a task to twice the limit, a company owner or admin beyond. Company owners change the default; an admin sees it. The server decides who may and applies the company's rules.
import { useMemo, useState } from "react";
import { Text } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { TASK_LIMIT_PATH, parseTaskLimit, readTaskLimit, type TaskLimitRead } from "../../../api/admin-task-limit.js";
import { createApiClient } from "../../../api/client.js";
import { ApiError } from "../../../api/errors.js";
import { useAppHost } from "../../../host.js";
import { Button } from "../../../design/Button.js";
import { Money } from "../../../design/Money.js";
import { TextField } from "../../../design/TextField.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { ReadSection, useAdminRead } from "../models/read.js";
import { AdminSection } from "../parts.js";

const reader = { parse: readTaskLimit };
export const TASK_LIMIT_WORDS = Object.freeze({
 title: "Default task limit",
 about: "Every task starts with a limit. A project's own limit comes first, then this default, then $10. When a task reaches its limit it asks to keep going: that adds half the limit (at least $5). The task's owner can take it up to twice the limit; past that only a company owner, a company admin or the project's admin can.",
 ownerOnly: "Only a company owner can change the default.",
 bad: "Use an amount above 0 and up to 1,000 dollars, with at most two decimals. It can't be above the hard cap per task. Leave it empty to use $10.",
 saved: "Saved. The new default applies to tasks that start from now on.",
 pending: "Sent for approval. The company's rules ask another admin to approve this change before it applies.",
 aboveCap: "The default can't be above the company's hard cap per task. Choose a lower default, or raise the hard cap first.",
 hardCap: "No raise goes past the hard cap per task. When a task is at the cap there is no Keep going card: it can only be closed.",
});
const W = TASK_LIMIT_WORDS;

export function TaskLimitSection() {
 const read = useAdminRead("task-limit", TASK_LIMIT_PATH, reader, { stable: true });
 return <ReadSection read={read} label="Default task limit">{limit => <Editor limit={limit} reload={() => { void read.refetch(); }} />}</ReadSection>;
}

function Editor({ limit, reload }: { limit: TaskLimitRead; reload: () => void }) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]), query = useQueryClient();
 const [amount, setAmount] = useState(limit.defaultUsd === null ? "" : String(limit.defaultUsd)), [busy, setBusy] = useState(false), [notice, setNotice] = useState<{ ok: boolean; text: string }>();
 const asked = parseTaskLimit(amount);
 // The hard cap per task bounds the default (the server refuses it too): an amount above it is never sent.
 const aboveCap = typeof asked === "number" && typeof limit.hardCapUsd === "number" && asked > limit.hardCapUsd;
 async function save() {
  if (asked === undefined || aboveCap) return;
  setBusy(true); setNotice(undefined);
  try {
   const answer = await api.sendAnswer("PUT", TASK_LIMIT_PATH, { expectedVersion: limit.version, defaultUsd: asked }, { parse: (body: unknown) => body }, { retry: "never" });
   // A change the company's rules send to a second admin is waiting, not saved (Cloud answers 202 with `pending`).
   const waiting = typeof answer === "object" && answer !== null && "pending" in answer;
   setNotice({ ok: true, text: waiting ? W.pending : W.saved });
   await query.invalidateQueries({ queryKey: ["admin", "lane-c", "task-limit"] }); reload();
  } catch (error) { setNotice({ ok: false, text: error instanceof ApiError ? error.message : "Couldn't save that. Try again." }); } finally { setBusy(false); }
 }
 return <AdminSection title={W.title} note={W.about}>
  {notice !== undefined && <p role={notice.ok ? "status" : "alert"} data-testid="task-limit-notice"><VisibleText text={notice.text} /></p>}
  <ul data-testid="task-limit-facts">
   <li data-testid="task-limit-ceiling">A task starts with <Money usd={limit.ceilingUsd} />{limit.defaultUsd === null ? " (nothing saved, so the $10 default applies)" : ""}.</li>
   <li data-testid="task-limit-step">Keep going adds <Money usd={limit.keepGoingStepUsd} />; the task's owner can go up to <Money usd={limit.ownerUpToUsd} />.</li>
   {limit.hardCapUsd !== undefined && <li data-testid="task-limit-hard-cap">Hard cap per task: {limit.hardCapUsd === null ? "none" : <Money usd={limit.hardCapUsd} />}. <VisibleText text={W.hardCap} /></li>}
  </ul>
  {limit.canChange
   ? <form aria-label="Change the default task limit" onSubmit={event => { event.preventDefault(); void save(); }}>
    <TextField label="Default task limit (dollars)" inputMode="decimal" value={amount} onChange={event => { setAmount(event.target.value); }} {...(asked === undefined ? { error: W.bad } : aboveCap ? { error: W.aboveCap } : {})} />
    <Button variant="primary" busy={busy} disabled={asked === undefined || aboveCap || asked === limit.defaultUsd} onClick={() => { void save(); }}>Save</Button>
   </form>
   : <Text component="p" c="dimmed" data-testid="task-limit-owner-only">{W.ownerOnly}</Text>}
 </AdminSection>;
}
