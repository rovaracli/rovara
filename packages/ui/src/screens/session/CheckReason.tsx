// Why a check gave no verdict on the change (Code API 1.36), in Code's own words: "Couldn't run: needs secret NAME", or "Already failing before this change". A check that could not run is never drawn as failed, and when its reason names a
// missing project secret the line carries one "Add NAME" button that opens the project's secrets form with that name filled in (the Environment tab's form, Batch 1205G). Nothing here guesses: a check Code said nothing about is drawn as before.
import { Button, Group, Text } from "@mantine/core";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { projectSecretsKey, useProjectSecretsApi } from "../../api/project-secrets.js";
import { paths } from "../../paths.js";
import { VisibleText } from "../../design/VisibleText.js";

export const ALREADY_FAILING_WORDS = "Already failing before this change";
export const couldntRunWords = (reason: string): string => "Couldn't run: " + reason;

/** The facts of a check that gave no verdict on the change. */
export interface CheckWhy { couldntRun?: string | undefined; alreadyFailing?: true | undefined }

/** The project secret names a "needs secret" reason names (at most four), in the order Code listed them. */
export function secretNamesIn(reason: string | undefined): string[] {
 const match = reason === undefined ? null : /\bneeds secrets?\s+([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*(?:\s*,\s*[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*)*)/u.exec(reason);
 return match === null ? [] : match[1]!.split(/\s*,\s*/u).slice(0, 4);
}

/** The project's secrets form, opened with a name filled in. */
export const addSecretPath = (project: string, name: string): string => paths.project(project) + "?tab=environment&secret=" + encodeURIComponent(name);

/** The words and colour of a check's badge: the verdict, unless Code says the check could not run or was already failing (a check with a reason line has no badge: the line says it). */
export function checkBadge(item: CheckWhy & { verdict: "pass" | "fail" | "unknown" }): { label: string; color: "green" | "red" | "gray" | "yellow" } {
 if (item.couldntRun !== undefined) return { label: "Couldn't run", color: "yellow" };
 if (item.alreadyFailing === true) return { label: "Already failing", color: "yellow" };
 return item.verdict === "pass" ? { label: "Passed", color: "green" } : item.verdict === "fail" ? { label: "Failed", color: "red" } : { label: "Not decided", color: "gray" };
}

/** What a list of checks says about itself, so the words add up: "2 recorded results" when every one gave a verdict, else "3 checks: 1 passed, 1 couldn't run, 1 already failing". */
export function recordedResultsWords(items: ReadonlyArray<CheckWhy & { verdict: "pass" | "fail" | "unknown" }>): string {
 const count = items.length, noted = items.filter(item => item.couldntRun !== undefined || item.alreadyFailing === true);
 if (noted.length === 0) return count === 1 ? "1 recorded result" : String(count) + " recorded results";
 const plain = items.filter(item => !noted.includes(item)), parts: Array<[number, string]> = [
  [plain.filter(item => item.verdict === "pass").length, "passed"], [plain.filter(item => item.verdict === "fail").length, "failed"], [plain.filter(item => item.verdict === "unknown").length, "not decided"],
  [items.filter(item => item.couldntRun !== undefined).length, "couldn't run"], [items.filter(item => item.couldntRun === undefined && item.alreadyFailing === true).length, "already failing"],
 ];
 return (count === 1 ? "1 check: " : String(count) + " checks: ") + parts.filter(([n]) => n > 0).map(([n, words]) => String(n) + " " + words).join(", ");
}

/**
 * The Add buttons for the project secrets a reason names. Only for a person who may add them: the project's secrets read says (`canEdit`), and a read that is not served, failed or says no draws nothing (a reader is never offered
 * a button that opens a form they cannot use). Nothing is read when there is no project or the reason names no secret.
 */
export function AddSecretButtons({ reason, project }: { reason: string | undefined; project: string | undefined }) {
 const names = project === undefined ? [] : secretNamesIn(reason);
 return project === undefined || names.length === 0 ? null : <AddForThoseWhoMay project={project} names={names} />;
}
function AddForThoseWhoMay({ project, names }: { project: string; names: readonly string[] }) {
 const api = useProjectSecretsApi(), read = useQuery({ queryKey: projectSecretsKey(project), queryFn: () => api.read(project), retry: false });
 if (read.data?.canEdit !== true) return null;
 return <>{" "}{names.map(name => <Button key={name} component={Link} to={addSecretPath(project, name)} size="compact-xs" variant="default" data-testid={`check-add-secret-${name}`}>{"Add " + name}</Button>)}</>;
}

/** The reason line of one check, with the Add button when a project secret is missing. Nothing for a check with nothing to say. */
export function CheckReason({ why, project, size = "xs" }: { why: CheckWhy; project?: string | undefined; size?: "xs" | "sm" }) {
 if (why.couldntRun === undefined && why.alreadyFailing !== true) return null;
 return <Group gap="xs" wrap="wrap" data-testid="check-reason">
  <Text size={size} c="dimmed" component="span"><VisibleText text={why.couldntRun !== undefined ? couldntRunWords(why.couldntRun) : ALREADY_FAILING_WORDS} /></Text>
  <AddSecretButtons reason={why.couldntRun} project={project} />
 </Group>;
}
