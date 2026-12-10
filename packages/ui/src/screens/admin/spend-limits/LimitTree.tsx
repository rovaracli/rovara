// One-plan 9.1: one tree of every limit a customer can hit, each number once, in plain words, with what happens when it is reached. Read only: each limit is changed in one place
// (the company limit on Models, the task limit and the overrides below on this page). A limit Rovara sets is labelled "Set by Rovara". A limit that is not set is said as what applies
// instead, never as "No limit".
import { Link } from "react-router";
import { Anchor, Table, Text, VisuallyHidden } from "@mantine/core";
import type { SpendLimitsRead } from "../../../api/admin-spend-limits.js";
import type { TaskLimitRead } from "../../../api/admin-task-limit.js";
import { Money } from "../../../design/Money.js";
import { AdminSection } from "../parts.js";

export const LIMIT_TREE_WORDS = Object.freeze({
 title: "Limits",
 companyUnset: "Not set yet. AI work waits until it is.",
 companyChange: "Change on Models",
 projectUnset: "None. The company limit applies.",
 personUnset: "None. The company limit applies.",
 backgroundUnset: "None. The company limit applies.",
 companyReached: "New work waits, and running tasks stop",
 asks: "Pauses and asks once",
 hardStop: "Stops; an admin raises it",
 stops: "Stops",
 setByRovara: "Set by Rovara",
 hardCap: "No raise or Keep going goes past it.",
 ownKey: "Calls on your own AI key are counted after they run, so a call already running can pass a limit. The next call is stopped.",
});
const W = LIMIT_TREE_WORDS;
type Row = { id: string; label: string; indent: boolean; amount: React.ReactNode; when: string; note?: React.ReactNode };

export function LimitTree({ limits, task }: { limits: SpendLimitsRead; task: TaskLimitRead | undefined }) {
 const d = limits.defaults, amount = (usd: number | null, unset: string) => (usd === null ? <Text span size="sm" c="dimmed">{unset}</Text> : <Money usd={usd} />);
 const projects = limits.lists["projects"]?.length ?? 0, people = limits.lists["people"]?.length ?? 0;
 const rows: Row[] = [
  { id: "company", label: "Company, each month", indent: false, amount: amount(d.companyMonthlyUsd, W.companyUnset), when: W.companyReached, note: <Anchor component={Link} to="/app/admin/ai-spending#ai-spending" fz="sm">{W.companyChange}</Anchor> },
  ...(task === undefined ? [] : [{ id: "task", label: "Each task, to start", indent: true, amount: <Money usd={task.ceilingUsd} />, when: W.asks, note: <>Keep going adds <Money usd={task.keepGoingStepUsd} /></> }]),
  { id: "project", label: "Each project, each month", indent: true, amount: amount(d.projectMonthlyUsd, W.projectUnset), when: W.hardStop, ...(projects > 0 ? { note: `${String(projects)} with their own limit` } : {}) },
  { id: "person", label: "Each person, each month", indent: true, amount: amount(d.memberMonthlyUsd, W.personUnset), when: W.hardStop, ...(people > 0 ? { note: `${String(people)} with their own limit` } : {}) },
  { id: "upkeep", label: "Nightly checks, each project, each month", indent: true, amount: amount(d.upkeepMonthlyUsd, W.backgroundUnset), when: W.stops },
  { id: "answers", label: "Answers, each month", indent: true, amount: amount(d.answersMonthlyUsd, W.backgroundUnset), when: W.stops },
 ];
 // The hard cap per task is Rovara's (the company cannot raise past it): shown only when there is one, labelled as Rovara's.
 const cap = task?.hardCapUsd ?? d.taskUsd;
 if (typeof cap === "number") rows.push({ id: "cap", label: "Most any one task may spend", indent: true, amount: <Money usd={cap} />, when: W.stops, note: <><Text span size="sm" fw={600} c="var(--rv-text)" data-testid="set-by-rovara">{W.setByRovara}</Text>. {W.hardCap}</> });
 return <AdminSection title={W.title} note={W.ownKey}>
  <Table.ScrollContainer minWidth={520}><Table verticalSpacing="xs" data-testid="limit-tree">
   <Table.Caption><VisuallyHidden>Every limit, from the company down</VisuallyHidden></Table.Caption>
   <Table.Thead><Table.Tr><Table.Th scope="col">Limit</Table.Th><Table.Th scope="col">Amount</Table.Th><Table.Th scope="col">When reached</Table.Th><Table.Th scope="col"><VisuallyHidden>Notes</VisuallyHidden></Table.Th></Table.Tr></Table.Thead>
   <Table.Tbody>{rows.map(row => <Table.Tr key={row.id} data-testid={"limit-" + row.id}>
    <Table.Th scope="row" fw={row.indent ? 400 : 600} {...(row.indent ? { pl: "xl" } : {})}>{row.label}</Table.Th>
    <Table.Td style={{ fontVariantNumeric: "tabular-nums" }}>{row.amount}</Table.Td><Table.Td>{row.when}</Table.Td><Table.Td c="dimmed" fz="sm">{row.note}</Table.Td>
   </Table.Tr>)}</Table.Tbody>
  </Table></Table.ScrollContainer>
 </AdminSection>;
}
