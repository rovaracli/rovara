import type { ProofRowModel, ProofState, ReadProofFailure, ReadProofItem, ReadProofRequirements, ReadRequirement, RequirementRowModel } from "../../api/work.js";
import { PROOF_FAILURES_SHOWN, checksStillRunning, countedRequirements, isNotChangingCheck, provenCount, requirementRows, requirementsNotListed, requirementsWords } from "../../api/work.js";
import { EvalResult } from "../../design/EvalResult.js";
import { StatusPill, type StatusTone } from "../../design/StatusDot.js";
import { VisibleText } from "../../design/VisibleText.js";
import { List, Text } from "@mantine/core";
import { useId, type ReactNode } from "react";
import { CheckReason } from "./CheckReason.js";

const STATE: Record<ProofState, { tone: StatusTone; label: string }> = {
 not_run: { tone: "idle", label: "Not run" }, running: { tone: "run", label: "Running" }, partly: { tone: "run", label: "Some checks" }, pass: { tone: "ok", label: "Pass" }, fail: { tone: "bad", label: "Fail" }, stale: { tone: "wait", label: "Out of date" },
};
const isEval = (item: ReadProofItem): item is ReadProofItem & { passed: number; total: number } => item.kind === "eval" && item.passed !== undefined && item.total !== undefined;

/** The proof table's frame, shared by the criteria table and the requirements table. */
function ProofTable({ caption, first, children }: { caption: string; first: string; children: ReactNode }) {
 return <div className="rv-table-wrap"><table className="rv-proof-table"><caption className="rv-visually-hidden">{caption}</caption><thead><tr><th scope="col">{first}</th><th scope="col">How it was checked</th><th scope="col">Result</th></tr></thead><tbody>{children}</tbody></table></div>;
}
const HowChecked = ({ children }: { children: ReactNode }) => <td className="rv-muted">{children}</td>;

/** One acceptance criterion's proof: how it was checked, the result and, for an eval, its box. */
export function ProofRow({ row }: { row: ProofRowModel }) {
 const { tone, label } = STATE[row.state], evals = row.items.filter(isEval);
 return <tr data-criterion={row.criterion.id} data-state={row.state}>
  <td><span className="mono">{row.criterion.id}</span> <VisibleText text={row.criterion.then} /></td>
  <HowChecked>{row.items.length === 0 ? "Not checked yet" : row.items.map(item => item.title).join(" · ")}{evals.map(item => <EvalResult key={item.id} passed={item.passed} total={item.total} bar={item.bar} failed={item.verdict === "fail"} />)}</HowChecked>
  <td><StatusPill tone={tone} label={label} /></td>
 </tr>;
}

/** One requirement Code counted: its words, the checks that spoke to it (never shown as a pass: only Code's result says "Proven"), and why it is not proven when it is not. */
export function RequirementRow({ row }: { row: RequirementRowModel }) {
 const evals = row.items.filter(isEval);
 return <tr data-requirement={row.id} data-result={row.result.result}>
  <td><span className="mono">{row.id}</span> <VisibleText text={row.text} /></td>
  <HowChecked>{row.items.length > 0 && <>{row.items.map(item => item.title).join(" · ")}. </>}{row.words.why}{evals.map(item => <EvalResult key={item.id} passed={item.passed} total={item.total} bar={item.bar} failed={item.verdict === "fail"} />)}</HowChecked>
  <td><StatusPill tone={row.words.tone} label={row.words.label} /></td>
 </tr>;
}

/**
 * TE-A6: the failing tests of the failed checks, each with the change that likely broke it or "unknown", as Code worded them. Plain text only (React escapes it; hidden characters are shown),
 * at most ten, and the rest counted. Nothing when Code sent none.
 */
export function FailingTests({ failures, notListed = 0 }: { failures: readonly ReadProofFailure[]; notListed?: number | undefined }) {
 const headingId = useId(), shown = failures.slice(0, PROOF_FAILURES_SHOWN), more = notListed + (failures.length - shown.length);
 if (shown.length === 0 && more === 0) return null;
 return <div className="rv-proof-failures" data-testid="failing-tests">
  <h4 id={headingId}>Failing tests</h4>
  {shown.length > 0 && <ul aria-labelledby={headingId}>{shown.map((row, index) => <li key={index}><span className="mono"><VisibleText text={row.test} /></span> <span className="rv-muted">(<VisibleText text={row.check} />)</span>: <VisibleText text={row.cause} /></li>)}</ul>}
  {more > 0 && <p className="rv-muted">and {more} more failing {more === 1 ? "test" : "tests"} not listed</p>}
 </div>;
}

/** The checks that gave no verdict on the change, said plainly above the table: why each could not run (with an Add button for a missing project secret), or that it was already failing. A check that could not run is never listed as failed. */
function CheckNotes({ items, project }: { items: readonly ReadProofItem[]; project: string | undefined }) {
 const noted = items.filter(item => item.couldntRun !== undefined || item.alreadyFailing === true);
 if (noted.length === 0) return null;
 return <List listStyleType="none" spacing={4} my="sm" aria-label="Checks with no verdict on this change" data-testid="proof-check-notes">{noted.map(item => <List.Item key={item.id} data-check-note={item.couldntRun !== undefined ? "couldnt_run" : "already_failing"}>
  <b><VisibleText text={item.title} /></b> <CheckReason why={item} project={project} size="sm" />
 </List.Item>)}</List>;
}

/** Every requirement Code counted, one row each in Code's order, so the rows add up to the count in the heading. */
function RequirementsTable({ requirements, plan, items }: { requirements: ReadProofRequirements; plan: readonly ReadRequirement[]; items: readonly ReadProofItem[] }) {
 const rows = requirementRows(requirements, plan, items), missing = requirementsNotListed(requirements);
 return <><ProofTable caption="Proof for each requirement" first="Requirement">{rows.map(row => <RequirementRow key={row.id} row={row} />)}</ProofTable>
  {missing > 0 && <Text size="sm" c="dimmed">{missing === 1 ? "1 more requirement is counted but not listed here." : String(missing) + " more requirements are counted but not listed here."}</Text>}</>;
}

/** The proof table: one row per criterion, then what else was checked, then the failing tests. A check that ran on older code says so, because a new push makes proof out of date. */
export function ProofStep({ rows, items, heading = "Proof", failures = [], failuresNotListed = 0, requirements, plan = [], project }: { project?: string | undefined; rows: readonly ProofRowModel[]; items: readonly ReadProofItem[]; heading?: string; failures?: readonly ReadProofFailure[] | undefined; failuresNotListed?: number | undefined; requirements?: ReadProofRequirements | undefined; plan?: readonly ReadRequirement[] | undefined }) {
 const [proven, total] = provenCount(rows), counted = countedRequirements(requirements), commit = items.find(item => item.commit !== undefined)?.commit, stale = rows.some(row => row.state === "stale");
 // Checks with a note ("Couldn't run", "Already failing") are said once, above the table, so "Also checked" leaves them out.
 const also = items.filter(item => item.criterionIds.length === 0 && item.couldntRun === undefined && item.alreadyFailing !== true);
 const guards = items.filter(item => isNotChangingCheck(item) && item.couldntRun === undefined && item.alreadyFailing !== true);
 return <section aria-label={heading} className="rv-proof">
  <div className="rv-section-head"><h3>{heading}</h3><span>{counted === undefined ? total === 0 ? "No criteria yet" : <StatusPill tone={proven === total ? "ok" : "idle"} label={`${proven} of ${total} criteria proven`} /> : <><StatusPill tone={counted.proven === counted.total ? "ok" : "idle"} label={requirementsWords(counted)} />{checksStillRunning(rows) && <> <StatusPill tone="run" label="Still running" /></>}</>}</span></div>
  {commit !== undefined && <p className="rv-muted rv-proof-note">Checked on commit <span className="mono">{commit.slice(0, 7)}</span>. {stale ? "Some of it ran on older code and is out of date." : "A new push makes this proof out of date until the checks run again."}</p>}
  <CheckNotes items={items} project={project} />
  {counted !== undefined ? <RequirementsTable requirements={counted} plan={plan} items={items} /> : rows.length > 0 && <ProofTable caption="Proof for each acceptance criterion" first="Criterion">{rows.map(row => <ProofRow key={row.criterion.id} row={row} />)}</ProofTable>}
  {guards.length > 0 && <Text size="sm" c="dimmed" mt={10} data-testid="not-changing-checks"><Text span fw={700} c="var(--rv-text)">Not changing (regression guards, not proof).</Text> {guards.map((item, index) => <span key={item.id}>{index > 0 ? " · " : ""}<VisibleText text={item.title} />{item.verdict === "fail" ? " (failed)" : ""}</span>)}</Text>}
  {also.length > 0 && <p className="rv-muted rv-proof-also"><b>Also checked.</b> {also.map((item, index) => <span key={item.id}>{index > 0 ? " · " : ""}<VisibleText text={item.title} />{item.verdict === "fail" ? " (failed)" : ""}</span>)}</p>}
  <FailingTests failures={failures} notListed={failuresNotListed} />
 </section>;
}
