// Why a check gave no verdict on the change (Code API 1.36), in Code's own words: "Couldn't run: needs secret NAME", or "Already failing before this change". A check that could not run is never drawn as failed, and when its reason names a
// missing project secret the line carries one "Add NAME" button that opens the project's secrets form with that name filled in (the Environment tab's form, Batch 1205G). Nothing here guesses: a check Code said nothing about is drawn as before.
import { Button, Group, Text } from "@mantine/core";
import { Link } from "react-router";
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

/** The words and colour of a check's badge: the verdict, unless Code says the check could not run or was already failing. */
export function checkBadge(item: CheckWhy & { verdict: "pass" | "fail" | "unknown" }): { label: string; color: "green" | "red" | "gray" | "yellow" } {
 if (item.couldntRun !== undefined) return { label: "Couldn't run", color: "yellow" };
 if (item.alreadyFailing === true) return { label: "Already failing", color: "yellow" };
 return item.verdict === "pass" ? { label: "Passed", color: "green" } : item.verdict === "fail" ? { label: "Failed", color: "red" } : { label: "Not decided", color: "gray" };
}

/** The Add buttons for the project secrets a reason names (nothing without a project, or when the reason names none). */
export function AddSecretButtons({ reason, project }: { reason: string | undefined; project: string | undefined }) {
 const names = project === undefined ? [] : secretNamesIn(reason);
 if (project === undefined || names.length === 0) return null;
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
