// Guided onboarding PR 13 (design section 4 "Notices when something breaks later"): GitHub or Slack removed, or Linear refusing Rovara's token, used to surface
// only as failed tasks. Now company owners and admins see one banner on every page and a card on Home, each pointing to Company settings, Connections. Read from
// the same real-state reads the Connections page uses (Code's GitHub health from #832, the company's Slack workspace, the Linear connection); nothing is stored. DEC 254zc(1): and a
// repository GitHub says moved to another owner or left the app's list, read from each project's checklist (Code's repos row `access`).
// 2026-12-05: the banner is the owner's "connections that need you" signal on every page (also inside Company settings), one line per connection with the button that starts the existing reconnect
// flow (Slack and Linear start their own consent, GitHub opens the connect step). A connection that still works but has not approved the permissions Rovara asks for now (Code's optional `reapprove`
// line on its Slack and Linear status, which Cloud passes on as `needsReapproval`) is one more line from the SAME reads. The banner can be hidden until the next page load; it is never dismissed for good.
// 2026-12-05 (Batch 1205E): ANY connected app missing a permission (Slack, Linear or GitHub) is a line, in Code's plain sentence when it sends one; with several apps the lines are compact; GitHub's button opens the installation settings page.
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router";
import { useIsFetching, useQueries, useQuery } from "@tanstack/react-query";
import { useOnboardingApi } from "../../api/onboarding.js";
import { useIntegrationsApi } from "../../api/integrations.js";
import { ApiError } from "../../api/errors.js";
import { setupChecklistKey, useSetupChecklistApi } from "../../api/setup-checklist.js";
import { useAppHost } from "../../host.js";
import { useNav } from "../account/use-nav.js";
import { Button as LinkButton } from "@mantine/core";
import { Banner } from "../../design/Banner.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { Button } from "../../design/Button.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { ConnectStepError } from "./ConnectStepError.js";
import { needsReapproval, reapproveSentence, type PermissionApp } from "./connection-words.js";
import { isGithubUrl } from "../../text/links.js";
import { useLinearConnect } from "./LinearConnect.js";
import { useSlackInstall } from "./SlackConnect.js";
import "./connect.css";

export const CONNECTIONS_PATH = "/app/admin/connections";
/** What the banner's button does: `slack` and `linear` start that vendor's consent (the same start as Company settings, Connections), `github` opens the connect step, `connections` opens the Connections page, `external` opens `href` (GitHub's installation settings, where an organization owner approves new permissions) in a new tab. */
export interface IntegrationAction { kind: "slack" | "linear" | "github" | "connections" | "external"; label: string; href?: string }
/** One broken integration, in the app's own words (account names are shown as quoted text) or Code's plain sentence, the app it is about, and the button that fixes it. */
export interface BrokenIntegration { key: string; app: PermissionApp; words: string; action: IntegrationAction }
const GITHUB_CONNECT_PATH = "/app/onboard?step=github";

/**
 * How many of the company's projects are asked about their repositories (each asks once, then again when its answer is a minute old and the person comes back to the tab or the page remounts).
 * Beta 2026-12-14: twenty checklist reads (6 to 11 s each on a busy Code) ran next to Today's task list on every page open. Five is what the banner asks; the repository notice of a project past the first five
 * needs Code to send it as a project notice (see Today's project notices), which is Code's change.
 */
export const REPO_NOTICE_PROJECTS = 5;
/**
 * Beta 2026-12-04: the banner is on every page, and it asked for every project's checklist the moment the page opened (7 reads of 2.5 to 3.7 s together, next to Home's own reads). It needs them only to
 * say a repository moved, which no first paint waits for, so it asks after the page has settled and two projects at a time. A project Home's "Finish setting up" card already read (same query key) is not asked again.
 */
export const REPO_NOTICE_PACING = { firstDelayMs: 2_000, stepMs: 1_000, atOnce: 2 };
/** How many of `total` projects may be asked about by now: none until the first delay, then `atOnce` more every step (the pacing is an object so tests can shorten it). Nothing is asked while `enabled` is false. */
function useStagedCount(total: number, enabled: boolean): number {
 const [count, setCount] = useState(0);
 useEffect(() => {
  if (!enabled || total === 0) return;
  let timer: ReturnType<typeof setTimeout> | undefined, now = 0;
  const grow = (): void => {
   now = Math.min(total, now + REPO_NOTICE_PACING.atOnce);
   setCount(now);
   if (now < total) timer = setTimeout(grow, REPO_NOTICE_PACING.stepMs);
  };
  timer = setTimeout(grow, REPO_NOTICE_PACING.firstDelayMs);
  return () => { if (timer !== undefined) clearTimeout(timer); };
 }, [enabled, total]);
 return enabled ? Math.min(count, total) : 0;
}
/**
 * DEC 254zc(1): the one fixed line for a repository GitHub says is gone from a project's reach, by Code's access word (from its signed webhooks: moved to another owner, or taken off the
 * Rovara app's repository list). The repository and project names are shown as quoted text; nothing else from Code is used.
 */
export const REPO_MOVED_WORDS = Object.freeze({
 transferred: (repository: string, project: string) => `${repository} in ${project} was moved to another GitHub owner. Tasks can't reach it until the project points at its new address.`,
 removed: (repository: string, project: string) => `${repository} in ${project} is no longer shared with the Rovara app on GitHub. Tasks can't reach it until it's added back.`,
});

/** Said once per failed read (the query's own error time), never with the answer's text: which read, and Cloud's status and code. */
const loggedFailures = new Set<string>();
function useLogFailure(source: string, read: { isError: boolean; error: unknown; errorUpdatedAt: number }): void {
 useEffect(() => {
  const id = `${source}:${String(read.errorUpdatedAt)}`;
  if (!read.isError || loggedFailures.has(id)) return;
  loggedFailures.add(id);
  console.warn("rovara.connection_banner_read_failed", { source, status: read.error instanceof ApiError ? read.error.status : undefined, code: read.error instanceof ApiError ? read.error.code : undefined });
 }, [source, read.isError, read.error, read.errorUpdatedAt]);
}

/** The company's broken integrations and whether the three connection reads have all answered (or failed), for a company owner or admin (nothing is asked for anyone else). */
function useIntegrationAttention(admin: boolean): { broken: BrokenIntegration[]; settled: boolean } {
 const onboarding = useOnboardingApi(), integrations = useIntegrationsApi();
 // The app's own freshness (15 s) and a re-read when the person comes back to the tab, so a fix made elsewhere clears the line at once instead of minutes later.
 const options = { enabled: admin, retry: false } as const;
 const github = useQuery({ queryKey: ["github", "connections"], queryFn: onboarding.githubConnections, ...options });
 const slack = useQuery({ queryKey: ["slack", "workspace"], queryFn: integrations.slackStatus, ...options });
 const linear = useQuery({ queryKey: ["linear", "status"], queryFn: integrations.linearStatus, ...options });
 useLogFailure("github", github);useLogFailure("slack", slack);useLogFailure("linear", linear);
 const nav = useNav(), checklist = useSetupChecklistApi();
 const projects = admin ? (nav?.projects ?? []).slice(0, REPO_NOTICE_PROJECTS).map(project => project.name) : [];
 // Nothing is asked while the task list is being read: it is the slowest read of the page, and these reads would take Code's time from it.
 const listBusy = useIsFetching({ queryKey: ["work", "tasks"] }) > 0;
 const asked = useStagedCount(projects.length, admin);
 const repositories = useQueries({ queries: projects.map((project, index) => ({ queryKey: setupChecklistKey(project), queryFn: () => checklist.status(project), ...options, staleTime: 60_000, enabled: admin && !listBusy && index < asked })) });
 if (!admin) return { broken: [], settled: false };
 const broken: BrokenIntegration[] = [];
 for (const item of github.data?.installations ?? []) {
  // A newer Code leaves an installation's id out of a member's answer; the account name tells the lines apart then.
  const id = item.installationId === undefined ? item.accountLogin : String(item.installationId);
  if (item.status === "suspended") broken.push({ key: `github-${id}`, app: "GitHub", words: `GitHub suspended the Rovara app on ${item.accountLogin}. Tasks can't reach its repos until it's reconnected.`, action: { kind: "github", label: "Fix GitHub connection" } });
  if (item.status === "uninstalled") broken.push({ key: `github-${id}`, app: "GitHub", words: `GitHub disconnected: the Rovara app was removed from ${item.accountLogin}. Reconnect it so tasks can reach its repos.`, action: { kind: "github", label: "Reconnect GitHub" } });
 }
 if (needsReapproval(github.data)) {
  const url = github.data?.reapproveUrl;
  broken.push({ key: "github-reapprove", app: "GitHub", words: reapproveSentence("GitHub", github.data), action: url !== undefined && isGithubUrl(url) ? { kind: "external", label: "Review GitHub permissions", href: url } : { kind: "connections", label: "Open Connections" } });
 }
 projects.forEach((project, index) => {
  for (const item of repositories[index]?.data?.repos.items ?? []) {
   if (item.access === undefined) continue;
   const repository = item.fullName ?? item.name;
   broken.push({ key: `repo-${project}-${repository}`, app: "GitHub", words: REPO_MOVED_WORDS[item.access](repository, project), action: { kind: "connections", label: "Open Connections" } });
  }
 });
 const ws = slack.data?.workspace ?? undefined;
 if (ws !== undefined && ws.state === "disconnected") broken.push({ key: "slack", app: "Slack", words: `Rovara was removed from ${ws.teamName ?? "your Slack workspace"}. Add it to Slack again to reconnect.`, action: { kind: "slack", label: "Reconnect Slack" } });
 if (ws !== undefined && ws.state === "connected" && needsReapproval(ws)) broken.push({ key: "slack-reapprove", app: "Slack", words: reapproveSentence("Slack", ws), action: { kind: "slack", label: "Re-approve Slack" } });
 if (linear.data?.status === "needs_reconnect") broken.push({ key: "linear", app: "Linear", words: `Linear refused Rovara's token${linear.data.workspace === undefined ? "" : ` for ${linear.data.workspace.name}`}. Reconnect Linear.`, action: { kind: "linear", label: "Reconnect Linear" } });
 if (linear.data?.status === "connected" && needsReapproval(linear.data)) broken.push({ key: "linear-reapprove", app: "Linear", words: reapproveSentence("Linear", linear.data), action: { kind: "linear", label: "Reconnect Linear" } });
 return { broken, settled: !github.isPending && !slack.isPending && !linear.isPending };
}
/** The company's broken integrations, for a company owner or admin (nothing is asked for anyone else). */
export function useBrokenIntegrations(admin: boolean): BrokenIntegration[] { return useIntegrationAttention(admin).broken; }

/** The button of one banner line: the existing start of that reconnect flow. A refusal is said under it in the flow's own words. */
function IntegrationActionButton({ item, compact }: { item: BrokenIntegration; compact: boolean }) {
 const slack = useSlackInstall(), linear = useLinearConnect(), host = useAppHost(), navigate = useNavigate();
 const { kind, label } = item.action, testId = `integration-action-${item.key}`;
 const wide = compact ? ACTION_WIDTH : undefined;
 if (kind === "external" && item.action.href !== undefined) return <LinkButton component="a" variant="default" size="sm" data-testid={testId} href={item.action.href} target="_blank" rel="noreferrer noopener" style={wide === undefined ? undefined : { width: wide }}>{label}</LinkButton>;
 if (kind === "github" || kind === "connections") return <Button variant="secondary" style={wide === undefined ? undefined : { width: wide }} data-testid={testId} onClick={() => { void navigate(kind === "github" ? GITHUB_CONNECT_PATH : CONNECTIONS_PATH); }}>{label}</Button>;
 const start = kind === "slack" ? slack : linear;
 return <><Button variant="secondary" busy={start.busy} style={wide === undefined ? undefined : { width: wide }} data-testid={testId} onClick={() => { void start.start(); }}>{label}</Button>
  {start.errorValue !== undefined && <ConnectStepError error={start.errorValue} fallback={`Couldn't start that just now. Try Company settings, Connections.`} testId={`${testId}-error`} onSignIn={() => host.signIn(host.currentPath())} />}</>;
}

/**
 * Owner 2026-12-05: say it once. What the banner covers right now, so Home's card does not repeat it: `undefined` while no banner is on the page (Home then shows every line), "reading" while
 * the banner waits for its reads (Home waits too, so a line never shows on Home and then moves up), else the keys the banner shows (folded or not). One page has one banner (the app shell's).
 */
type BannerCover = undefined | "reading" | ReadonlySet<string>;
let bannerCover: BannerCover;
const coverListeners = new Set<() => void>();
function setBannerCover(next: BannerCover): void { bannerCover = next; for (const listener of coverListeners) listener(); }
const subscribeCover = (listener: () => void) => { coverListeners.add(listener); return () => { coverListeners.delete(listener); }; };
const readCover = (): BannerCover => bannerCover;
/** Whether the banner on this page shows (or is about to show) the line `key`. */
function useCoveredByBanner(): (key: string) => boolean {
 const cover = useSyncExternalStore(subscribeCover, readCover, readCover);
 return key => cover === "reading" || (cover !== undefined && cover.has(key));
}

/** The one width of every action button when several apps are listed. */
const ACTION_WIDTH = "14rem";
/** Text with the pieces that hold a hyphen between letters (an organization or workspace name such as "example-org") kept on one line; the text itself is unchanged. */
function NoBreakHyphens({ text }: { text: string }) {
 return <>{visibleText(text).split(/(\S*[A-Za-z0-9]-[A-Za-z0-9]\S*)/u).map((part, index) => index % 2 === 1 ? <span key={index} style={{ whiteSpace: "nowrap" }}>{part}</span> : part)}</>;
}
const needAction = (count: number) => count === 1 ? "A connection needs your action" : `${String(count)} connections need your action`;
/**
 * The banner on every page (company owners and admins only): one line per connection with its button, until the state clears. "Hide for now" folds it to one line for as long as this page stays open
 * (it comes back on the next load while the problem remains, and at once when another connection needs action). It shows nothing until the connection reads have answered, so it never appears and goes
 * again; a read that fails adds nothing (it is logged), and the rest still show.
 */
export function IntegrationBanner({ admin }: { admin: boolean }) {
 const { broken, settled } = useIntegrationAttention(admin);
 const [hidden, setHidden] = useState<ReadonlySet<string>>();
 // What Home must not repeat: one string per state, so the store changes only when the lines do.
 const cover = !admin ? undefined : settled ? JSON.stringify(broken.map(item => item.key)) : "reading";
 useEffect(() => {
  if (cover === undefined) return;
  setBannerCover(cover === "reading" ? "reading" : new Set(JSON.parse(cover) as string[]));
  return () => { setBannerCover(undefined); };
 }, [cover]);
 if (!settled || broken.length === 0) return null;
 const compact = broken.length > 1;
 const folded = hidden !== undefined && broken.every(item => hidden.has(item.key));
 // The shell sits outside the screens' Mantine area, so the banner brings its own (the GitHub link is a Mantine button).
 return <MantineAppearance><div data-testid="integration-banner" data-folded={folded || undefined} style={{ marginBottom: "var(--rv-space-4)" }}>
  {folded ? <Banner tone="warning" headingLevel={2} title={needAction(broken.length)} action={<Button onClick={() => setHidden(undefined)} data-testid="integration-banner-show">Show</Button>} />
   : <Banner tone="warning" headingLevel={2} title={needAction(broken.length)} action={<Button onClick={() => setHidden(new Set(broken.map(item => item.key)))} data-testid="integration-banner-hide">Hide for now</Button>}>
    <ul data-testid="integration-banner-lines" data-compact={compact || undefined} style={{ listStyle: "none", margin: "var(--rv-space-2) 0 0", padding: 0, display: "grid", gap: compact ? "var(--rv-space-1)" : "var(--rv-space-2)", fontSize: compact ? "var(--rv-font-sm)" : undefined }}>{broken.map(item => <li key={item.key} data-testid="integration-banner-line" data-app={item.app} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--rv-space-2)" }}>
     {compact && <strong data-testid="integration-banner-app" style={{ flex: "0 0 4.5rem" }}>{item.app}</strong>}
     <span style={compact ? { flex: "1 1 18rem", minWidth: 0 } : undefined}><NoBreakHyphens text={item.words} /></span>
     {/* The buttons share one column of one width (right-aligned) when several apps are listed, so they line up whatever their words. */}
     <span style={compact ? { flex: `0 0 ${ACTION_WIDTH}`, display: "flex", justifyContent: "flex-end", alignItems: "center", flexWrap: "wrap" } : { display: "contents" }}><IntegrationActionButton item={item} compact={compact} /></span>
    </li>)}</ul>
   </Banner>}
 </div></MantineAppearance>;
}

/** The Home card: every broken integration the banner does not already show, each with the way out. */
export function IntegrationNoticeCards({ admin }: { admin: boolean }) {
 const covered = useCoveredByBanner();
 const broken = useBrokenIntegrations(admin).filter(item => !covered(item.key));
 if (broken.length === 0) return null;
 return <ol className="rv-attention-list" aria-label="Connections that need attention">{broken.map(item => <li key={item.key} className="rv-attention-row" data-testid="integration-notice"><article><div className="rv-attention-content">
  <h2>Connection needs attention</h2><p className="rv-attention-reason"><VisibleText text={item.words} /></p>
 </div><div className="rv-attention-actions"><Link className="rv-attention-open" to={CONNECTIONS_PATH}>Open Connections</Link></div></article></li>)}</ol>;
}
