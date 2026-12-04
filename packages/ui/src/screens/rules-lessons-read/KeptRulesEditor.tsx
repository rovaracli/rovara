// The rules a project keeps in Rovara, edited here by the project's administrator or a company owner or admin (Code decides when the save arrives). Only these rules are edited: the repository's own
// `.rovara/playbook.yaml` is read only and is never written from this page. The save replaces the whole list under the version the person opened; Code's refusal (the rules changed meanwhile, not allowed,
// a repository that is not the project's, a size limit) is shown in Code's words, and nothing is sent twice.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PROJECT_RULE_LIMITS, type ProjectRulesSaveRequest } from "@agentx/contracts/web";
import { ApiError } from "../../api/errors.js";
import { useProjectRulesApi } from "../../api/project-rules.js";
import { Button } from "../../design/Button.js";
import { Select } from "../../design/Select.js";
import { TextArea } from "../../design/TextArea.js";
import { VisibleText } from "../../design/VisibleText.js";

export const KEPT_RULES_QUERY = (project: string) => ["project-rules", project] as const;
const EVERY_STEP = "any", WHOLE_PROJECT = "*";
const STEP_OPTIONS = [{ value: EVERY_STEP, label: "Every step that takes project rules" }, { value: "plan", label: "Plan" }, { value: "plan_critic", label: "Plan check" }, { value: "build", label: "Build" }, { value: "review", label: "Review" }] as const;
type Draft = { key: number; id?: string | undefined; text: string; stage: string; repo: string };
let next = 0;
const blank = (): Draft => ({ key: next++, text: "", stage: EVERY_STEP, repo: WHOLE_PROJECT });

/** The editor, under the project-wide rules. `repos`: the project's repository names (the repository choice is offered only for more than one). */
export function KeptRulesEditor({ project, repos, onClose }: { project: string; repos: readonly string[]; onClose: () => void }) {
 const api = useProjectRulesApi(), client = useQueryClient(), read = useQuery({ queryKey: KEPT_RULES_QUERY(project), queryFn: () => api.read(project), retry: false, refetchOnMount: "always", staleTime: 0 });
 const [drafts, setDrafts] = useState<Draft[]>([]), [opened, setOpened] = useState<number>(), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>(), [saved, setSaved] = useState(false);
 // The list the person opened: loaded once per version read (a reload after a stale refusal starts again from the newest).
 // (React's "adjust state while rendering": the draft list is replaced when a newer version has been read, never by an effect.)
 if (read.data !== undefined && !read.isFetching && read.data.version !== opened) {
  setOpened(read.data.version);
  setDrafts(read.data.rules.map(rule => ({ key: next++, id: rule.id, text: rule.text, stage: rule.stage ?? EVERY_STEP, repo: rule.repo ?? WHOLE_PROJECT })));
 }
 const multiRepo = repos.length > 1, change = (key: number, patch: Partial<Draft>) => { setDrafts(current => current.map(one => one.key === key ? { ...one, ...patch } : one));setSaved(false); };
 const empty = drafts.some(draft => draft.text.trim() === ""), full = drafts.length >= PROJECT_RULE_LIMITS.maxRules;
 async function save() {
  if (opened === undefined || busy) return;
  if (empty) { setProblem("A rule has no text. Write it or remove it.");return; }
  setBusy(true);setProblem(undefined);setSaved(false);
  const body: ProjectRulesSaveRequest = { requestId: crypto.randomUUID(), expectedVersion: opened, rules: drafts.map(draft => ({ ...(draft.id === undefined ? {} : { id: draft.id }), text: draft.text.trim(), ...(draft.stage === EVERY_STEP ? {} : { stage: draft.stage as "plan" }), ...(draft.repo === WHOLE_PROJECT ? {} : { repo: draft.repo }) })) };
  try {
   await api.save(project, body);
   setSaved(true);setOpened(undefined);
   await client.invalidateQueries();
  } catch (failure) {
   setProblem(failure instanceof ApiError && failure.status !== 0 ? failure.message : "That didn't go through. Try again.");
   // The rules changed meanwhile: read the newest so the next save is made over it.
   if (failure instanceof ApiError && failure.code === "CHANGE_STALE") { setOpened(undefined);void read.refetch(); }
  } finally { setBusy(false); }
 }
 return <section className="hww-editor" aria-labelledby="hww-editor-title" data-testid="kept-rules-editor">
  <h4 id="hww-editor-title" tabIndex={-1}>Rules kept in Rovara</h4>
  <p className="hww-quiet">These are told to the agent in addition to the rules in the repository&rsquo;s <code>.rovara/playbook.yaml</code>. That file is only read here. To change it, change it in the repository.</p>
  {read.isPending && <p role="status">Loading the rules kept in Rovara</p>}
  {read.isError && drafts.length === 0 && <p role="alert"><VisibleText text={read.error instanceof ApiError ? read.error.message : "The rules kept in Rovara could not be read."} /> <Button variant="quiet" onClick={() => { void read.refetch(); }}>Try again</Button></p>}
  {read.data !== undefined && <>
   {drafts.length === 0 && <p className="hww-quiet">No rules are kept in Rovara yet.</p>}
   <ol className="hww-editor-list">{drafts.map((draft, index) => <li key={draft.key} data-testid="kept-rule-draft">
    <TextArea label={"Rule " + String(index + 1)} value={draft.text} maxLength={PROJECT_RULE_LIMITS.maxRuleCharacters} rows={3} disabled={busy} onChange={event => change(draft.key, { text: event.currentTarget.value })} />
    <div className="hww-editor-where">
     <Select label={"Applies to, rule " + String(index + 1)} value={draft.stage} options={STEP_OPTIONS} disabled={busy} onValueChange={value => change(draft.key, { stage: value })} />
     {multiRepo && <Select label={"Repo, rule " + String(index + 1)} value={draft.repo} options={[{ value: WHOLE_PROJECT, label: "The whole project" }, ...repos.map(name => ({ value: name, label: name }))]} disabled={busy} onValueChange={value => change(draft.key, { repo: value })} />}
     <Button variant="quiet" disabled={busy} aria-label={"Remove rule " + String(index + 1)} onClick={() => { setDrafts(current => current.filter(one => one.key !== draft.key));setSaved(false); }}>Remove</Button>
    </div>
   </li>)}</ol>
   <div className="hww-editor-act">
    <Button disabled={busy || full} onClick={() => { setDrafts(current => [...current, blank()]);setSaved(false); }}>Add a rule</Button>
    <Button variant="primary" busy={busy} disabled={opened === undefined} onClick={() => { void save(); }}>Save rules</Button>
    <Button variant="quiet" disabled={busy} onClick={onClose}>Close</Button>
   </div>
   {full && <p className="hww-quiet">A project keeps at most {PROJECT_RULE_LIMITS.maxRules} rules.</p>}
  </>}
  {problem !== undefined && <p role="alert" data-testid="kept-rules-problem"><VisibleText text={problem} /></p>}
  {saved && <p role="status" data-testid="kept-rules-saved">Saved. New tasks are given these rules.</p>}
 </section>;
}
