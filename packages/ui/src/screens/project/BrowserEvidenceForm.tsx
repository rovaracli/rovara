// TE-H1: the "Browser evidence" form on the project's Settings tab. For a change to a web app Rovara starts the app with the command given here, opens the changed pages before and after the change, and attaches the two
// pictures to the task's evidence. The form holds how the app starts (a start command, a port, a page that says it is up), which repository it lives in (asked only when the project has several) and its pages, each with
// the repository files that make it. Only a company owner or admin saves it (Code decides; a refusal is shown in Code's words). Mantine only.
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Group, NativeSelect, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { ApiError } from "../../api/errors.js";
import { browserEvidenceKey, useBrowserEvidenceApi, type BrowserEvidenceRecipe, type BrowserEvidenceView } from "../../api/browser-evidence.js";

export const BROWSER_EVIDENCE_WORDS = {
  title: "Browser evidence",
  off: "Off. Rovara takes no before and after pictures of your pages.",
  on: (pages: number) => `On. Rovara opens ${String(pages)} ${pages === 1 ? "page" : "pages"} before and after a change.`,
  reading: "Reading.", readError: "Couldn't read it just now.", retry: "Try again",
  intro: "For a change to a web app, Rovara starts the app, opens the pages the change touched before and after it, and shows the two pictures on the task. Nothing secret goes here.",
  notAllowed: "Only a company owner or admin can set up browser evidence.",
  command: "Start command", commandHint: "The command that starts the app, for example npm run dev.",
  port: "Port", portHint: "The port the app listens on, 1024 to 65535.",
  ready: "Ready page", readyHint: "A page that answers once the app is up. It is / when left empty.",
  repository: "Repository", repositoryHint: "The repository the app lives in.",
  pages: "Pages", pagesHint: "Each page is a path on the app and the files in the repository that make it, one pattern a line, for example src/pricing/**.",
  route: "Page path", files: "Files", addPage: "Add a page", removePage: "Remove this page",
  save: "Save", saving: "Saving", saved: "Saved.", remove: "Turn off and remove", removed: "Removed. Browser evidence is off.",
  sendError: "That couldn't be saved just now. Try again.",
  needCommand: "Say how the app starts.", needPort: "The port is a number from 1024 to 65535.", needRoute: "Add at least one page.", needPath: "Each page path starts with /.", needFiles: "Give each page at least one file pattern.", needRepository: "Choose the repository the app lives in.",
} as const;
const W = BROWSER_EVIDENCE_WORDS;
/** The statuses of a refusal whose sentence is shown (the server passes Code's own sentence on for these only). */
const SHOWN: ReadonlySet<number> = new Set([400, 403, 409, 503]);
const PAGES_MAX = 50;

/** The name of a project repository as the recipe says it: its name in the project, else the last part of its full name. */
export const repositoryName = (repository: { name?: string | undefined; fullName: string }): string => repository.name ?? repository.fullName.split("/").pop() ?? repository.fullName;

interface Page { key: number; path: string; files: string }
interface Draft { command: string; port: string; ready: string; repository: string; pages: Page[] }
let pageKeys = 0;
const page = (path = "", files = ""): Page => ({ key: pageKeys += 1, path, files });
const draftOf = (recipe: BrowserEvidenceRecipe | undefined, repositories: readonly string[]): Draft => ({
  command: recipe?.startCommand ?? "", port: recipe === undefined ? "3000" : String(recipe.port), ready: recipe?.readyPath ?? "",
  // One repository: it is the app's. Several: the saved one, else none chosen yet.
  repository: repositories.length === 1 ? repositories[0]! : recipe?.repository !== undefined && repositories.includes(recipe.repository) ? recipe.repository : "",
  pages: recipe === undefined || recipe.routes.length === 0 ? [page()] : recipe.routes.map((route) => page(route.path, route.files.join("\n"))),
});
const globs = (text: string): string[] => text.split("\n").map((line) => line.trim()).filter((line) => line !== "");

/** The recipe the draft makes, or the sentence that says what to fix. Members of the saved recipe the form does not edit (masks, a sign-in, a framework, video) are carried through. */
export function recipeOf(draft: Draft, saved: BrowserEvidenceRecipe | undefined, repositories: readonly string[]): { recipe: BrowserEvidenceRecipe } | { problem: string } {
  const command = draft.command.trim(), port = Number(draft.port.trim());
  if (command === "") return { problem: W.needCommand };
  if (!/^\d{1,5}$/u.test(draft.port.trim()) || port < 1_024 || port > 65_535) return { problem: W.needPort };
  if (repositories.length > 1 && draft.repository === "") return { problem: W.needRepository };
  const pages = draft.pages.filter((one) => one.path.trim() !== "" || one.files.trim() !== "");
  if (pages.length === 0) return { problem: W.needRoute };
  const routes: BrowserEvidenceRecipe["routes"] = [];
  for (const one of pages) {
    const files = globs(one.files);
    if (!one.path.trim().startsWith("/")) return { problem: W.needPath };
    if (files.length === 0) return { problem: W.needFiles };
    const kept = saved?.routes.find((route) => route.path === one.path.trim());
    routes.push({ ...kept, path: one.path.trim(), files });
  }
  // The form's own members are rebuilt below; the saved recipe's others stay.
  const rest: Record<string, unknown> = { ...saved };
  delete rest["repository"]; delete rest["readyPath"];
  return { recipe: { ...rest, startCommand: command, port, ...(draft.ready.trim() === "" ? {} : { readyPath: draft.ready.trim() }), ...(draft.repository === "" ? {} : { repository: draft.repository }), routes } };
}

/** The form: loaded from Code's saved recipe (or empty), saved whole, removed with the version the person opened. `repositories`: the project's repository names. */
export function BrowserEvidenceForm({ project, repositories, view }: { project: string; repositories: readonly string[]; view: BrowserEvidenceView }) {
  const api = useBrowserEvidenceApi(), query = useQueryClient();
  const [draft, setDraft] = useState<Draft>(() => draftOf(view.recipe, repositories));
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>(), [done, setDone] = useState<string>();
  // One request id per action until it succeeds: a retry after a failure repeats the same id, which Code answers with the state and never does twice. Made on a click, never on a render.
  const ids = useRef(new Map<string, string>());
  const sending = useRef(false);
  // An edit ends the request ids made so far: a save after a failed one carries different content, so it must not reuse the old id (Code answers a repeated id with what the first did).
  const set = (patch: Partial<Draft>) => { ids.current.clear();setDraft({ ...draft, ...patch });setDone(undefined); };
  const setPage = (key: number, patch: Partial<Page>) => { set({ pages: draft.pages.map((one) => (one.key === key ? { ...one, ...patch } : one)) }); };

  async function send(action: "save" | "remove") {
    if (sending.current) return;
    const made = action === "save" ? recipeOf(draft, view.recipe, repositories) : undefined;
    if (made !== undefined && "problem" in made) { setProblem(made.problem);return; }
    sending.current = true; setBusy(true); setProblem(undefined); setDone(undefined);
    const key = action + ":" + String(view.version), id = ids.current.get(key) ?? crypto.randomUUID();
    ids.current.set(key, id);
    try {
      const answered = made === undefined ? await api.remove(project, id, view.version) : await api.save(project, id, view.version, made.recipe);
      ids.current.delete(key);
      query.setQueryData(browserEvidenceKey(project), answered);
      if (action === "remove") setDraft(draftOf(undefined, repositories));
      setDone(action === "save" ? W.saved : W.removed);
    } catch (caught) {
      // The sentence of a refusal (Code's own, or Cloud's fixed words) is shown as it came; any other failure is the one sentence above. A refusal Code gave ends this id; a stale version is read again.
      setProblem(caught instanceof ApiError && SHOWN.has(caught.status) && caught.code !== "INVALID_RESPONSE" && caught.message.trim() !== "" ? caught.message : W.sendError);
      if (caught instanceof ApiError && caught.status >= 400 && caught.status < 500) { ids.current.delete(key); void query.invalidateQueries({ queryKey: browserEvidenceKey(project) }); }
    } finally { sending.current = false;setBusy(false); }
  }

  return <Stack gap="sm" mt="sm" data-testid="browser-evidence-form">
    <Text size="sm">{W.intro}</Text>
    <TextInput label={W.command} description={W.commandHint} value={draft.command} onChange={(event) => { set({ command: event.currentTarget.value }); }} autoComplete="off" />
    <Group align="flex-start" grow>
      <TextInput label={W.port} description={W.portHint} inputMode="numeric" value={draft.port} onChange={(event) => { set({ port: event.currentTarget.value }); }} autoComplete="off" />
      <TextInput label={W.ready} description={W.readyHint} placeholder="/" value={draft.ready} onChange={(event) => { set({ ready: event.currentTarget.value }); }} autoComplete="off" />
    </Group>
    {repositories.length > 1 && <NativeSelect label={W.repository} description={W.repositoryHint} data-testid="browser-evidence-repository" value={draft.repository} onChange={(event) => { set({ repository: event.currentTarget.value }); }}
      data={[{ value: "", label: "Choose one", disabled: true }, ...repositories.map((name) => ({ value: name, label: name }))]} />}
    <Stack gap="xs" component="fieldset" m={0} p={0} style={{ border: 0 }}>
      <Text component="legend" fw={600}>{W.pages}</Text>
      <Text size="sm" c="dimmed">{W.pagesHint}</Text>
      {draft.pages.map((one, index) => <Group key={one.key} align="flex-start" wrap="nowrap" gap="sm" data-testid="browser-evidence-page">
        <TextInput label={W.route} aria-label={`${W.route} ${String(index + 1)}`} placeholder="/pricing" value={one.path} onChange={(event) => { setPage(one.key, { path: event.currentTarget.value }); }} autoComplete="off" />
        <Textarea label={W.files} aria-label={`${W.files} ${String(index + 1)}`} placeholder="src/pricing/**" rows={3} style={{ flex: 1 }} value={one.files} onChange={(event) => { setPage(one.key, { files: event.currentTarget.value }); }} />
        {draft.pages.length > 1 && <Button variant="subtle" mt={24} onClick={() => { set({ pages: draft.pages.filter((other) => other.key !== one.key) }); }}>{W.removePage}</Button>}
      </Group>)}
      {draft.pages.length < PAGES_MAX && <Group><Button variant="default" onClick={() => { set({ pages: [...draft.pages, page()] }); }}>{W.addPage}</Button></Group>}
    </Stack>
    {problem !== undefined && <Alert color="red" role="alert" data-testid="browser-evidence-problem">{problem}</Alert>}
    {done !== undefined && <Text size="sm" role="status" data-testid="browser-evidence-done">{done}</Text>}
    <Group>
      <Button disabled={busy} data-testid="browser-evidence-save" onClick={() => { void send("save"); }}>{busy ? W.saving : W.save}</Button>
      {view.version > 0 && <Button variant="default" disabled={busy} data-testid="browser-evidence-remove" onClick={() => { void send("remove"); }}>{W.remove}</Button>}
    </Group>
  </Stack>;
}

/** The recipe's current state for the row's one line: loaded from Code once, kept in the query cache (a save or a removal writes the answer there). */
export function useBrowserEvidence(project: string, enabled: boolean) {
  const api = useBrowserEvidenceApi();
  return useQuery({ queryKey: browserEvidenceKey(project), queryFn: () => api.read(project), retry: false, enabled });
}
