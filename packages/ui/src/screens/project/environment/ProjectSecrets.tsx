// The project's secrets (Batch 1205G, gap 7, B4): the NAMES a project holds, with Add, Replace and Remove for the people Code says may change them (`canEdit` on this read). A value is write-only: it is typed once into a
// masked field, sent once, cleared at once and never shown again. Remove asks in place (no browser dialog). A setup banner above can open the form with a name filled in. Words are Cloud's; Code's refusals are shown as sent.
import { useEffect, useRef, useState, type RefObject } from "react";
import { Alert, Button, Group, Paper, PasswordInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PROJECT_SECRET_NAME, PROJECT_SECRET_VALUE_MAX, PROJECT_SECRET_VALUE_MIN, type ProjectSecretStatus } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { projectSecretsAbsent, projectSecretsKey, useProjectSecretsApi } from "../../../api/project-secrets.js";
import { saveOutcomeUnknown } from "../../../api/environment.js";
import { servedReadState } from "../../../api/served-read.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { viewerTime } from "../../../design/viewer-time.js";

export const SECRET_WORDS = {
 title: "Project secrets",
 about: "Setup lines that name a secret get it as an environment variable for that one command. A value is saved once and is never shown again.",
 loading: "Reading the project's secrets", readFailed: "Couldn't read the project's secrets. Try again.", retry: "Try again",
 notYet: "Project secrets aren't available on this Rovara yet.",
 none: "No secrets are saved for this project.",
 readOnly: "Only a company owner or admin, or this project's administrator, can change the project's secrets.",
 set: (at: string | undefined) => at === undefined ? "Set" : `Set ${at}`, removing: "Being removed. Save a value again to bring it back.",
 add: "Add a secret", replace: "Replace", remove: "Remove", cancel: "Cancel", keep: "Keep it",
 nameLabel: "Name", nameHelp: "Capital letters, digits and underscores, starting with a letter. This is the variable the setup line reads.", nameBad: "A secret's name is capital letters, digits and underscores, starting with a letter.",
 valueLabel: "Value", valueHelp: `One line, ${String(PROJECT_SECRET_VALUE_MIN)} to ${String(PROJECT_SECRET_VALUE_MAX)} characters. It is not shown again after you save.`, valueBad: `A value is one line of ${String(PROJECT_SECRET_VALUE_MIN)} to ${String(PROJECT_SECRET_VALUE_MAX)} characters.`,
 save: "Save secret", saving: "Saving", removing2: "Removing",
 saved: (name: string) => `Saved ${name}. The value is not shown again. Press Get ready or Continue to run setup again with it.`, removed: (name: string) => `Removed ${name}. Rovara keeps the value for 7 days in case you need it back.`,
 confirmRemove: (name: string) => `Remove ${name}? Setup lines that name it will not run until it is added again.`, confirmYes: "Yes, remove it",
 unknown: "Rovara didn't hear back, so this may or may not have been saved. The list was read again. Check it before you try again.",
 failed: "Couldn't reach Rovara. Nothing was changed. Try again.",
 bannerAdd: (name: string) => `Add ${name}`, bannerReader: "A project administrator needs to add it.",
} as const;

type Form = { mode: "add" | "replace"; name: string; revision: number };
export function ProjectSecrets({ project, prefill }: { project: string; /** A name a setup banner asks for: opens the add form with it filled in (a new ask is a new `key`). */ prefill?: string | undefined }) {
 const api = useProjectSecretsApi(), client = useQueryClient();
 const read = useQuery({ queryKey: projectSecretsKey(project), queryFn: () => api.read(project), retry: false });
 const { data, staleSince } = servedReadState(read);
 const [form, setForm] = useState<Form | undefined>(() => prefill === undefined ? undefined : { mode: "add", name: prefill, revision: 0 }), [name, setName] = useState(prefill ?? ""), [value, setValue] = useState(""), [tried, setTried] = useState(false);
 const [removing, setRemoving] = useState<string>(), [busy, setBusy] = useState<"save" | "remove">(), [said, setSaid] = useState<string>(), [problem, setProblem] = useState<string>();
 const sending = useRef(false), panel = useRef<HTMLDivElement>(null);
 // Keyboard and screen-reader focus follows the person: opening the form puts focus in its first empty field (the value, when the name is already filled in); closing it, saving or answering Remove puts it back on something that
 // still exists. A step is never left with focus on a control that has gone.
 const nameField = useRef<HTMLInputElement>(null), valueField = useRef<HTMLInputElement>(null), addButton = useRef<HTMLButtonElement>(null), saidLine = useRef<HTMLParagraphElement>(null), keepButton = useRef<HTMLButtonElement>(null);
 const [focusNext, setFocusNext] = useState<"form" | "add" | "said" | "keep">(prefill === undefined ? "add" : "form"), [focusTick, setFocusTick] = useState(prefill === undefined ? 0 : 1);
 const focusTo = (where: "form" | "add" | "said" | "keep") => { setFocusNext(where);setFocusTick(tick => tick + 1); };
 useEffect(() => { if (prefill !== undefined) panel.current?.scrollIntoView?.({ block: "nearest" }); }, [prefill]);
 const loaded = data !== undefined;
 useEffect(() => {
  if (focusTick === 0) return;
  const target: RefObject<HTMLElement | null> = focusNext === "form" ? (nameField.current?.value === "" ? nameField : valueField) : focusNext === "add" ? addButton : focusNext === "said" ? saidLine : keepButton;
  target.current?.focus({ preventScroll: false });
 }, [focusTick, focusNext, loaded]);
 if (read.isPending) return <Skeleton label={SECRET_WORDS.loading} />;
 if (data === undefined) {
  if (read.isError && projectSecretsAbsent(read.error)) return <Paper withBorder p="lg" component="section" aria-label={SECRET_WORDS.title} data-testid="project-secrets"><Title order={3}>{SECRET_WORDS.title}</Title><Text size="sm" c="dimmed" data-testid="project-secrets-not-yet">{SECRET_WORDS.notYet}</Text></Paper>;
  return <Alert color="red" role="alert" data-testid="project-secrets-failed"><Group justify="space-between"><Text size="sm">{SECRET_WORDS.readFailed}</Text><Button size="xs" variant="default" onClick={() => { void read.refetch(); }}>{SECRET_WORDS.retry}</Button></Group></Alert>;
 }
 const shown = data.secrets.filter(one => one.state !== "not_set"), canEdit = data.canEdit && staleSince === undefined;
 const open = (next: Form) => { setForm(next);setName(next.name);setValue("");setTried(false);setRemoving(undefined);setSaid(undefined);setProblem(undefined);focusTo("form"); };
 const close = (back = true) => { setForm(undefined);setName("");setValue("");setTried(false);if (back) focusTo("add"); };
 const refuse = (caught: unknown) => {
  if (caught instanceof ApiError && saveOutcomeUnknown(caught)) { setProblem(SECRET_WORDS.unknown);void read.refetch();return; }
  setProblem(caught instanceof ApiError ? caught.message : SECRET_WORDS.failed);
  // A stale revision (someone else changed it) is read again, so the next press carries the current one.
  if (caught instanceof ApiError && caught.code === "CHANGE_STALE") void read.refetch();
 };
 async function submit() {
  if (form === undefined || sending.current) return;
  setTried(true);
  const trimmed = name.trim();
  if (!PROJECT_SECRET_NAME.test(trimmed) || value.length < PROJECT_SECRET_VALUE_MIN || value.length > PROJECT_SECRET_VALUE_MAX || /[\p{Cc}\p{Cf}]/u.test(value)) return;
  // The revision comes from the list now: a name already saved is a Replace whatever the button was.
  const current = data!.secrets.find(one => one.name === trimmed), revision = current?.revision ?? 0;
  sending.current = true;setBusy("save");setProblem(undefined);setSaid(undefined);
  try {
   await api.save(project, trimmed, { requestId: crypto.randomUUID(), expectedRevision: revision, value });
   setSaid(SECRET_WORDS.saved(trimmed));close(false);focusTo("said");
   await client.invalidateQueries({ queryKey: projectSecretsKey(project) });
  } catch (caught) { refuse(caught); }
  finally { sending.current = false;setBusy(undefined);setValue(""); }
 }
 async function confirmRemove(one: ProjectSecretStatus) {
  if (sending.current) return;
  sending.current = true;setBusy("remove");setProblem(undefined);setSaid(undefined);
  try {
   await api.remove(project, one.name, { requestId: crypto.randomUUID(), expectedRevision: one.revision });
   setSaid(SECRET_WORDS.removed(one.name));setRemoving(undefined);focusTo("said");
   await client.invalidateQueries({ queryKey: projectSecretsKey(project) });
  } catch (caught) { refuse(caught);setRemoving(undefined);focusTo("add"); }
  finally { sending.current = false;setBusy(undefined); }
 }
 const nameBad = tried && !PROJECT_SECRET_NAME.test(name.trim()), valueBad = tried && (value.length < PROJECT_SECRET_VALUE_MIN || value.length > PROJECT_SECRET_VALUE_MAX || /[\p{Cc}\p{Cf}]/u.test(value));
 return <Paper withBorder p="lg" component="section" aria-label={SECRET_WORDS.title} data-testid="project-secrets" ref={panel}>
  <Stack gap="md">
   <Group justify="space-between" align="flex-start" wrap="wrap">
    <Stack gap={4}><Title order={3}>{SECRET_WORDS.title}</Title><Text size="sm" c="dimmed">{SECRET_WORDS.about}</Text></Stack>
    {canEdit && form === undefined && <Button ref={addButton} variant="default" onClick={() => { open({ mode: "add", name: "", revision: 0 }); }} data-testid="project-secrets-add">{SECRET_WORDS.add}</Button>}
   </Group>
   {data.canEdit === false && <Text size="sm" c="dimmed" data-testid="project-secrets-readonly">{SECRET_WORDS.readOnly}</Text>}
   {said !== undefined && <Text ref={saidLine} size="sm" role="status" tabIndex={-1} data-testid="project-secrets-said" style={{ outline: "none" }}>{said}</Text>}
   {problem !== undefined && <Alert color="red" role="alert" data-testid="project-secrets-problem"><Text size="sm"><VisibleText text={problem} /></Text></Alert>}
   {shown.length === 0 ? <Text size="sm" data-testid="project-secrets-none">{SECRET_WORDS.none}</Text> : <Stack gap="xs" component="ul" m={0} p={0} style={{ listStyle: "none" }} aria-label={SECRET_WORDS.title}>{shown.map(one => <li key={one.name} data-testid={`project-secret-${one.name}`}>
    <Group justify="space-between" wrap="wrap" gap="sm">
     <Stack gap={0} miw={0}><Text ff="monospace" fw={600} style={{ overflowWrap: "anywhere" }}><VisibleText text={one.name} /></Text>
      <Text size="sm" c="dimmed">{one.state === "being_removed" ? SECRET_WORDS.removing : SECRET_WORDS.set(one.setAt !== undefined && Number.isFinite(Date.parse(one.setAt)) ? viewerTime(one.setAt, { month: "short", day: "numeric", year: "numeric" }) : undefined)}</Text></Stack>
     {canEdit && removing !== one.name && <Group gap="xs"><Button size="xs" variant="default" disabled={busy !== undefined} onClick={() => { open({ mode: "replace", name: one.name, revision: one.revision }); }} aria-label={`${SECRET_WORDS.replace} ${one.name}`} data-testid={`project-secret-replace-${one.name}`}>{one.state === "being_removed" ? SECRET_WORDS.add : SECRET_WORDS.replace}</Button>
      {one.state === "set" && <Button size="xs" variant="default" disabled={busy !== undefined} onClick={() => { setRemoving(one.name);close(false);setSaid(undefined);setProblem(undefined);focusTo("keep"); }} aria-label={`${SECRET_WORDS.remove} ${one.name}`} data-testid={`project-secret-remove-${one.name}`}>{SECRET_WORDS.remove}</Button>}</Group>}
    </Group>
    {canEdit && removing === one.name && <Alert color="yellow" mt="xs" role="group" aria-label={SECRET_WORDS.confirmRemove(one.name)} data-testid={`project-secret-confirm-${one.name}`}><Stack gap="xs"><Text size="sm">{SECRET_WORDS.confirmRemove(one.name)}</Text>
     <Group gap="xs"><Button size="xs" color="red" loading={busy === "remove"} onClick={() => { void confirmRemove(one); }} data-testid={`project-secret-confirm-yes-${one.name}`}>{SECRET_WORDS.confirmYes}</Button><Button ref={keepButton} size="xs" variant="default" disabled={busy !== undefined} onClick={() => { setRemoving(undefined);focusTo("add"); }}>{SECRET_WORDS.keep}</Button></Group></Stack></Alert>}
   </li>)}</Stack>}
   {canEdit && form !== undefined && <Stack component="form" gap="sm" data-testid="project-secrets-form" aria-label={form.mode === "add" ? SECRET_WORDS.add : `${SECRET_WORDS.replace} ${form.name}`} onSubmit={event => { event.preventDefault();void submit(); }}>
    <TextInput ref={nameField} label={SECRET_WORDS.nameLabel} description={SECRET_WORDS.nameHelp} value={name} readOnly={form.mode === "replace"} autoComplete="off" spellCheck={false} maxLength={64} styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
     onChange={event => { setName(event.currentTarget.value.toUpperCase()); }} error={nameBad ? SECRET_WORDS.nameBad : undefined} data-testid="project-secrets-name" />
    <PasswordInput ref={valueField} label={SECRET_WORDS.valueLabel} description={SECRET_WORDS.valueHelp} value={value} autoComplete="new-password" maxLength={PROJECT_SECRET_VALUE_MAX}
     onChange={event => { setValue(event.currentTarget.value); }} error={valueBad ? SECRET_WORDS.valueBad : undefined} data-testid="project-secrets-value" />
    <Group gap="xs"><Button type="submit" loading={busy === "save"} data-testid="project-secrets-save">{busy === "save" ? SECRET_WORDS.saving : SECRET_WORDS.save}</Button><Button variant="default" disabled={busy !== undefined} onClick={() => { close(); }}>{SECRET_WORDS.cancel}</Button></Group>
   </Stack>}
  </Stack>
 </Paper>;
}
