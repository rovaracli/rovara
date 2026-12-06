// One row per repository of the project: its status, what Code says about it (its own words when it is not saved, else the revision and how many lines and checks) and the install script action.
import { Button, Table, Text, VisuallyHidden } from "@mantine/core";
import type { EnvironmentRepoView } from "@agentx/contracts/web";
import { VisibleText } from "../../../design/VisibleText.js";
import { ReadinessBadge } from "./ReadinessBadge.js";
import { STATE_LABEL, WORDS } from "./environment-text.js";

/** What the action on a row is: a saved script is viewed or edited; a repository with none can be given one by a person who may save; the rest (can't read, other address, unknown) show no script. */
export function actionFor(repo: EnvironmentRepoView, canEdit: boolean): "view" | "edit" | "add" | undefined {
 if (repo.state === "set_up" && repo.current !== undefined) return canEdit ? "edit" : "view";
 return repo.state === "not_set_up" && canEdit ? "add" : undefined;
}
// At phone width (G1205-239) the table stacks (project.css, `data-stacks-narrow`): each repository is one block (name, status, detail, action), so Detail wraps and nothing scrolls sideways. From 768px up it is the table it was.
/** `addIsNext`: whether "Add install script" is the step a person takes next for a repository with no saved setup. It is not while the page is waiting for something else first (a secret to add, a run going, a draft to Save), and then the row neither shows the button nor points at it. */
export function RepoTable({ repos, canEdit, disabled, onOpen, addIsNext = () => true }: { repos: readonly EnvironmentRepoView[]; canEdit: boolean; disabled: boolean; onOpen: (repo: string) => void; addIsNext?: (repo: string) => boolean }) {
 return <Table.ScrollContainer minWidth={0}><Table verticalSpacing="sm" data-stacks-narrow="true" data-testid="environment-table">
  <Table.Thead><Table.Tr><Table.Th>{WORDS.repo}</Table.Th><Table.Th>{WORDS.status}</Table.Th><Table.Th>{WORDS.detail}</Table.Th><Table.Th><VisuallyHidden>{WORDS.action}</VisuallyHidden></Table.Th></Table.Tr></Table.Thead>
  <Table.Tbody>{repos.map(repo => {
   const { label, tone } = STATE_LABEL[repo.state], next = repo.state !== "not_set_up" || addIsNext(repo.repo), action = next ? actionFor(repo, canEdit) : undefined;
   // A repository with no saved setup says Cloud's own sentence, chosen by the state key: Code's words for it point at Get ready, which this page does not offer yet. Every other state shows Code's words.
   const detail = repo.state === "set_up" && repo.current !== undefined ? WORDS.detailSaved(repo.current.revision, repo.current.install.length, repo.current.checks.length) : repo.state === "not_set_up" ? (next ? WORDS.notSetUp(canEdit) : WORDS.notSavedYet) : repo.words;
   return <Table.Tr key={repo.repo} data-testid={`environment-repo-${repo.repo}`}>
    <Table.Td fw={600}><VisibleText text={repo.repo} /></Table.Td>
    <Table.Td><ReadinessBadge label={label} tone={tone} /></Table.Td>
    <Table.Td data-testid={`environment-detail-${repo.repo}`}>{detail === undefined ? null : <VisibleText text={detail} />}
     {/* What the repository waits for, in Code's words ("Pending: package token (GitHub Packages)"), kept across a reload, also after Skip for now. */}
     {repo.pending?.map((one, index) => one.words === "" ? null : <Text key={`p${String(index)}`} size="sm" c="dimmed" data-testid={`environment-pending-${repo.repo}`}><VisibleText text={one.words} /></Text>)}
    </Table.Td>
    <Table.Td ta="right" data-cell="action">{action !== undefined && <Button size="xs" variant="default" disabled={disabled} onClick={() => { onOpen(repo.repo); }} data-testid={`environment-open-${repo.repo}`} aria-label={`${WORDS[action]}: ${repo.repo}`}>{WORDS[action]}</Button>}</Table.Td>
   </Table.Tr>;
  })}</Table.Tbody>
 </Table></Table.ScrollContainer>;
}
