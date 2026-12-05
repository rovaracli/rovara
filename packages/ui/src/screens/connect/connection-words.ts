// The app's own words for a connected app that works but has not approved the permissions Rovara asks for now. Batch 1205E: Code's newer reads carry a plain sentence (`reapprove`) and the permission names
// (`missing`) for Slack, Linear and GitHub; this file's sentences are the fallback when Code sends only the flag (an older Code), and Cloud's own words for the confirmations after coming back.
// One place, so the banner and Company settings, Connections say the same thing.
export const SLACK_REAPPROVE_WORDS = "Slack needs a new permission so Rovara can read direct messages.";
export const LINEAR_REAPPROVE_WORDS = "Linear needs a new permission so Rovara can be assigned issues and mentioned in them.";
export const GITHUB_REAPPROVE_WORDS = "GitHub has new permissions the Rovara app needs. A GitHub organization owner has to approve them.";
/** The three apps whose permissions are watched. */
export type PermissionApp = "Slack" | "Linear" | "GitHub";
/** What a status read says about permissions: Code's optional sentence, names and (GitHub's) address, and the flag Cloud keeps. */
export interface ReapproveFacts { needsReapproval?: boolean | undefined; reapprove?: string | undefined; missing?: readonly string[] | undefined; reapproveUrl?: string | undefined }
/** Whether the read says the app is missing a permission: the flag, a sentence, or a non-empty list of names. */
export const needsReapproval = (facts: ReapproveFacts | undefined): boolean => facts !== undefined && (facts.needsReapproval === true || (facts.reapprove ?? "") !== "" || (facts.missing?.length ?? 0) > 0);
/** The sentence to show for an app that is missing a permission: Code's own plain sentence when it sent one, else the app's words. */
export function reapproveSentence(app: PermissionApp, facts: ReapproveFacts | undefined): string {
 const served = facts?.reapprove;
 if (served !== undefined && served !== "") return served;
 return app === "Slack" ? SLACK_REAPPROVE_WORDS : app === "Linear" ? LINEAR_REAPPROVE_WORDS : GITHUB_REAPPROVE_WORDS;
}
/** The permission names as one short line ("Missing: a, b"), or undefined when none were sent. */
export function missingLine(missing: readonly string[] | undefined): string | undefined {
 return missing === undefined || missing.length === 0 ? undefined : `Missing: ${missing.join(", ")}`;
}
/** After coming back from Slack: re-approving an existing workspace says what Rovara can do now; a first install says where Rovara is. */
export const SLACK_REAPPROVED_WORDS = "Slack re-approved. Rovara has the permissions it asked for.";
export const SLACK_ADDED_WORDS = (workspace: string | undefined) => `Rovara was added to ${workspace ?? "your Slack workspace"}.`;
export const SLACK_MISMATCH_WORDS = (workspace: string | undefined) => `Rovara was added to ${workspace ?? "a different Slack workspace"}, not the one you signed in from. A company owner can disconnect it in Company settings, Connections.`;
/** After coming back from Linear. */
export const LINEAR_RECONNECTED_WORDS = "Linear reconnected.";
export const LINEAR_CONNECTED_WORDS = (workspace: string) => `Linear connected to ${workspace}.`;
/** When the return could not be read at all (the kept result is gone or Rovara could not be asked). */
export const RETURN_FAILED_WORDS = (app: "Slack" | "Linear") => `Couldn't confirm ${app} just now. Check Company settings, Connections.`;
