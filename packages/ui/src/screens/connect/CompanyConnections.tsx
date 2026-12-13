import { viewerTime } from "../../design/viewer-time.js";
// Guided onboarding PR 12b (design section 4 "Connections page", section 3 shared rules; DEC 254l item 2): Company settings, Connections. Each integration with
// its account name, who connected it and when, its health, Reconnect and Disconnect. Connect: a company owner or admin. Disconnect: a company OWNER only
// (Cloud checks it before Code is asked; Code checks again). Everything shown is read from Code through Cloud; refusals show Cloud's fixed words.
import { useState, type ReactNode } from "react";
import { Button as LinkButton, Group } from "@mantine/core";
import { Link } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useOnboardingApi } from "../../api/onboarding.js";
import { useIntegrationsApi } from "../../api/integrations.js";
import { ApiError } from "../../api/errors.js";
import { isGithubUrl } from "../../text/links.js";
import { Button } from "../../design/Button.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { StatusPill } from "../../design/StatusDot.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useSlackInstall } from "./SlackConnect.js";
import { useGithubConnect } from "../onboarding/steps/ConnectGithubStep.js";
import { LinearConnectButton } from "./LinearConnect.js";
import { missingLine, needsReapproval, reapproveSentence } from "./connection-words.js";
import { GenericConnections } from "./GenericConnections.js";
import { LinearPeople } from "./LinearPeople.js";
import { SlackPeople } from "./SlackPeople.js";
import { readFailure } from "./read-failure.js";
import "./connect.css";

type Role = "owner" | "admin" | "member";
/** A disconnect's refusal in the app's own words, chosen by the error's code (never the server's text); a GitHub in-use refusal names the projects Cloud read. */
function disconnectWords(error: unknown, what: string): string {
 const fallback = `${what} could not be disconnected just now; try again.`;
 if (!(error instanceof ApiError)) return fallback;
 // Cloud's in-use sentence names the projects; the app reads the names back only when every one is a project name, and writes its own sentence.
 const named = /^Projects still use this GitHub connection: ([a-z0-9, -]{1,4000})\. Remove its repositories from them first\.$/u.exec(error.message)?.[1]?.split(", ");
 const projects = named !== undefined && named.length <= 100 && named.every(name => /^[a-z][a-z0-9-]{0,62}$/u.test(name)) ? named : undefined;
 switch (error.code) {
  case "FORBIDDEN": return `Only a company owner can disconnect ${what}.`;
  case "NOT_FOUND": case "SLACK_NOT_CONNECTED": case "LINEAR_NOT_CONNECTED": return `${what} isn't connected to your company.`;
  case "NOT_ON_CODE_YET": return `Disconnecting ${what} isn't available yet.`;
  case "GITHUB_IN_USE": return projects === undefined || projects.length === 0 ? "Projects still use this GitHub connection. Remove its repositories from them first." : `Projects still use this GitHub connection: ${projects.join(", ")}. Remove its repositories from them first.`;
  case "NO_COMPANY": return "You're not in a company yet.";
  default: return fallback;
 }
}
const when = (at: string) => { const date = new Date(at);return Number.isNaN(date.getTime()) ? "at an unknown time" : `on ${viewerTime(date, { dateStyle: "medium" })}`; };
const byWords = (by: { kind: string; name?: string | undefined } | undefined) => by === undefined ? "" : by.kind === "operator" ? "by a Rovara operator" : by.name === undefined ? "by a teammate" : `by ${by.name}`;

/** The permission names an app is missing, as a short list under its sentence (nothing when Code sent none). */
function MissingList({ missing, testId }: { missing: readonly string[] | undefined; testId: string }) {
 if (missing === undefined || missing.length === 0) return null;
 return <ul style={{ margin: "var(--rv-space-1) 0 0", paddingLeft: "1.25rem", fontSize: "var(--rv-font-sm)" }} data-testid={testId} aria-label={missingLine(missing)}>{missing.map(name => <li key={name}><VisibleText text={name} /></li>)}</ul>;
}

/** One "Disconnect" with its confirm, the owner-only rule, and the result. */
function Disconnect({ what, effect, role, testId, run }: { what: string; effect: string; role: Role; testId: string; run: () => Promise<ReactNode> }) {
 const [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [done, setDone] = useState<ReactNode>();
 if (role !== "owner") return <p className="rv-connect-note" data-testid={`${testId}-owner-only`}>Only a company owner can disconnect {what}.</p>;
 if (done !== undefined) return <div role="status" data-testid={`${testId}-done`}>{done}</div>;
 async function go() {
  setBusy(true);setError(undefined);
  try { setDone(await run());setConfirming(false); }
  catch (caught) { setError(disconnectWords(caught, what)); }
  finally { setBusy(false); }
 }
 return <div className="rv-connect-disconnect">
  {!confirming ? <Button variant="danger" data-testid={`${testId}-disconnect`} onClick={() => { setConfirming(true);setError(undefined); }}>Disconnect</Button> : <div data-testid={`${testId}-confirm`}>
   <p><strong>Disconnect {what}?</strong> {effect}</p>
   <div className="rv-connect-actions"><Button variant="danger" busy={busy} data-testid={`${testId}-disconnect-confirm`} onClick={() => { void go(); }}>Disconnect {what}</Button><Button onClick={() => setConfirming(false)}>Cancel</Button></div>
  </div>}
  {error !== undefined && <p role="alert" data-testid={`${testId}-error`}><VisibleText text={error} /></p>}
 </div>;
}

/** GitHub has new permissions the Rovara app needs: Code's plain sentence (or the app's), the names, and the button that opens GitHub's installation settings, where an organization owner approves them. */
function GithubPermissions({ facts }: { facts: Parameters<typeof needsReapproval>[0] }) {
 if (!needsReapproval(facts)) return null;
 const url = facts?.reapproveUrl;
 return <div data-testid="connections-github-reapprove">
  <p><VisibleText text={reapproveSentence("GitHub", facts)} /></p>
  <MissingList missing={facts?.missing} testId="connections-github-missing" />
  {url !== undefined && isGithubUrl(url) && <MantineAppearance><Group gap="sm" mt="xs"><LinkButton component="a" variant="default" data-testid="connections-github-review" href={url} target="_blank" rel="noreferrer noopener">Review GitHub permissions</LinkButton></Group></MantineAppearance>}
 </div>;
}

function GithubConnections({ role }: { role: Role }) {
 const api = useOnboardingApi(), query = useQueryClient();
 const read = useQuery({ queryKey: ["github", "connections"], queryFn: api.githubConnections, retry: false });
 const canConnect = role === "owner" || role === "admin", github = useGithubConnect();
 return <section className="rv-connect-row" aria-label="GitHub" data-testid="connections-github">
  <h3>GitHub</h3>
  {read.isPending ? <p>Checking GitHub…</p> : read.isError ? <><p data-testid="connections-github-error"><VisibleText text={readFailure(read.error, "The company's GitHub connections could not be read just now; try again.")} /></p><Button onClick={() => { void read.refetch(); }}>Try again</Button></>
   : read.data.installations.length === 0 ? <><p>GitHub isn't connected. Nothing works without code.</p>{canConnect && <Link className="rv-button rv-button-primary" to="/app/onboard?step=github">Connect GitHub</Link>}</>
   : <><GithubPermissions facts={read.data} /><ul className="rv-connect-list">{read.data.installations.map(item => {
    const health = item.status === "suspended" ? { label: "Suspended on GitHub", tone: "bad" as const } : item.status === "uninstalled" ? { label: "Removed on GitHub", tone: "bad" as const } : item.status === "active" ? { label: "Working", tone: "ok" as const } : { label: "Connected", tone: "idle" as const };
    const id = item.installationId;
    return <li key={id ?? item.accountLogin} data-testid="connections-github-account">
     <p><strong><VisibleText text={item.accountLogin} /></strong>{item.accountType === undefined ? "" : item.accountType === "Organization" ? " (organization)" : " (personal account)"} <StatusPill tone={health.tone} label={health.label} /></p>
     <p className="rv-connect-note">Connected <VisibleText text={`${byWords(item.connectedBy)} ${when(item.connectedAt)}`.trim()} />.</p>
     {(item.status === "suspended" || item.status === "uninstalled") && <p data-testid="connections-github-broken">GitHub disconnected. Reconnect it so tasks can reach this account's repos.</p>}
     <div className="rv-connect-actions">{canConnect && item.status !== "active" && item.status !== undefined && <Link className="rv-button" to="/app/onboard?step=github">Reconnect</Link>}</div>
     {/* A newer Code leaves the installation id out of a member's answer: nothing here can name the installation, so no Disconnect is offered. */}
     {id !== undefined && <Disconnect what="GitHub" role={role} testId={`github-${String(id)}`} effect="Rovara stops using its repos. This is refused while projects use them: remove those repos from the projects first." run={async () => {
      const done = await api.githubDisconnect(id);
      void query.invalidateQueries({ queryKey: ["github"] });
      const url = done.uninstallUrl !== undefined && isGithubUrl(done.uninstallUrl) ? done.uninstallUrl : undefined;
      return <><p><VisibleText text={`Disconnected ${done.accountLogin}.`} /></p>{url !== undefined && <p>To remove the Rovara app from GitHub too, <a href={url} target="_blank" rel="noreferrer noopener">open GitHub's settings</a>.</p>}</>;
     }} />}
    </li>;
   })}</ul>{canConnect && <AddAnotherGithub github={github} />}</>}
 </section>;
}

/** Another GitHub account or organization (Code binds more than one installation to a company): GitHub's install page opens for the person to pick the account, and the app comes back to the list to connect. An app already installed on GitHub but not shown here is found by the second button. */
function AddAnotherGithub({ github }: { github: ReturnType<typeof useGithubConnect> }) {
 return <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }} data-testid="connections-github-add-another">
  <Button variant="primary" busy={github.busy} data-testid="connections-github-add" onClick={() => { void github.start("install"); }}>Add another GitHub account or organization</Button>
  <Button busy={github.busy} data-testid="connections-github-find" onClick={() => { void github.start("authorize"); }}>Installed it on GitHub already? Show my accounts</Button>
  {github.error !== undefined && <p role="alert" data-testid="connections-github-add-error"><VisibleText text={github.error} /></p>}
 </div>;
}

function SlackConnection({ role }: { role: Role }) {
 const api = useIntegrationsApi(), query = useQueryClient(), install = useSlackInstall();
 const read = useQuery({ queryKey: ["slack", "workspace"], queryFn: api.slackStatus, retry: false });
 const canConnect = role === "owner" || role === "admin", ws = read.data?.workspace ?? undefined;
 return <section className="rv-connect-row" aria-label="Slack" data-testid="connections-slack">
  <h3>Slack <span className="rv-connect-optional">Optional</span></h3>
  {read.isPending ? <p>Checking Slack…</p> : read.isError ? <><p data-testid="connections-slack-error"><VisibleText text={readFailure(read.error, "The company's Slack connection could not be read just now; try again.")} /></p><Button onClick={() => { void read.refetch(); }}>Try again</Button></> : <>
   {ws === undefined ? <p>Rovara isn't in a Slack workspace.</p> : <>
    <p><strong><VisibleText text={ws.teamName ?? "Your Slack workspace"} /></strong> <StatusPill tone={ws.state === "connected" ? "ok" : "bad"} label={ws.state === "connected" ? "Working" : "Removed in Slack"} /></p>
    <p className="rv-connect-note">Added <VisibleText text={`${byWords(ws.connectedBy)} ${when(ws.connectedAt)}`.trim()} />.</p>
    {ws.state === "disconnected" && <p data-testid="connections-slack-broken">Rovara was removed from Slack. Add it again to reconnect.</p>}
    {ws.state === "connected" && needsReapproval(ws) && <><p data-testid="connections-slack-reapprove"><VisibleText text={reapproveSentence("Slack", ws)} /> Until then Rovara works as before.</p><MissingList missing={ws.missing} testId="connections-slack-missing" /></>}
    {ws.state === "connected" && <SlackPeople role={role} />}
   </>}
   {canConnect && (ws === undefined || ws.state === "disconnected" || needsReapproval(ws)) && <div className="rv-connect-actions"><Button variant="primary" busy={install.busy} data-testid="connections-slack-add" onClick={() => { void install.start(); }}>{ws === undefined ? "Add to Slack" : ws.state === "disconnected" ? "Reconnect Slack" : "Re-approve Slack"}</Button></div>}
   {install.error !== undefined && <p role="alert"><VisibleText text={install.error} /></p>}
   {ws !== undefined && ws.state === "connected" && <Disconnect what="Slack" role={role} testId="slack" effect="Rovara leaves the workspace, its bot token is revoked, and every project loses its linked channel." run={async () => {
    const done = await api.slackDisconnect();
    void query.invalidateQueries({ queryKey: ["slack"] });
    return <><p><VisibleText text={`Rovara was removed from ${done.workspaceName ?? "your Slack workspace"}.`} /></p>{done.projectsLosingChannel.length > 0 && <p>Projects that lost their channel: <VisibleText text={done.projectsLosingChannel.join(", ")} />.</p>}</>;
   }} />}
  </>}
 </section>;
}

/** When to reconnect a Linear connection that still works. */
export const LINEAR_RECONNECT_NOTE = "Reconnect Linear when Rovara needs new permissions, such as being assigned issues or mentioned in them. You approve them in Linear.";
function LinearConnection({ role }: { role: Role }) {
 const api = useIntegrationsApi(), query = useQueryClient();
 const read = useQuery({ queryKey: ["linear", "status"], queryFn: api.linearStatus, retry: false });
 const canConnect = role === "owner" || role === "admin", data = read.data;
 return <section className="rv-connect-row" aria-label="Linear" data-testid="connections-linear">
  <h3>Linear <span className="rv-connect-optional">Optional</span></h3>
  {read.isPending ? <p>Checking Linear…</p> : read.isError || data === undefined ? <><p data-testid="connections-linear-error"><VisibleText text={readFailure(read.error, "The company's Linear connection could not be read just now; try again.")} /></p><Button onClick={() => { void read.refetch(); }}>Try again</Button></> : <>
   {data.workspace === undefined ? <p>Linear isn't connected.</p> : <>
    <p><strong><VisibleText text={data.workspace.name} /></strong> <StatusPill tone={data.status === "connected" ? "ok" : "bad"} label={data.status === "connected" ? "Working" : data.status === "needs_reconnect" ? "Needs reconnecting" : "Disconnected"} /></p>
    {data.connectedAt !== undefined && <p className="rv-connect-note">Connected <VisibleText text={`${data.connectedBy?.name === undefined ? "" : `by ${data.connectedBy.name} `}${when(data.connectedAt)}`} />.</p>}
    {data.status === "needs_reconnect" && <p data-testid="connections-linear-broken">Linear refused Rovara's token. Reconnect Linear.</p>}
    {data.status === "connected" && needsReapproval(data) && <><p data-testid="connections-linear-reapprove"><VisibleText text={reapproveSentence("Linear", data)} /> Reconnect Linear to approve it.</p><MissingList missing={data.missing} testId="connections-linear-missing" /></>}
    {data.status === "connected" && <LinearPeople role={role} />}
   </>}
   {canConnect && data.status !== "connected" && <div className="rv-connect-actions"><LinearConnectButton label={data.workspace === undefined ? "Connect Linear" : "Reconnect Linear"} /></div>}
   {/* Code's status carries no missing-permissions flag, so a working connection can always be reconnected: it is how an owner or admin approves the new permissions Rovara asks for. */}
   {canConnect && data.status === "connected" && data.workspace !== undefined && <p style={{ margin: 0, color: "var(--rv-text-muted)", fontSize: "var(--rv-font-sm)" }} data-testid="connections-linear-reconnect-note">{LINEAR_RECONNECT_NOTE}</p>}
   {/* Reconnect and Disconnect sit side by side, at the same height; Disconnect is the red one. */}
   {data.workspace !== undefined && <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--rv-space-2)" }} data-testid="connections-linear-reconnect">
   {canConnect && data.status === "connected" && data.workspace !== undefined && <LinearConnectButton variant="secondary" label="Reconnect Linear" />}
   {data.workspace !== undefined && data.status !== "disconnected" && <Disconnect what="Linear" role={role} testId="linear" effect="Rovara's Linear token is revoked and every project's Linear team is cleared." run={async () => {
    const done = await api.linearDisconnect();
    void query.invalidateQueries({ queryKey: ["linear"] });
    return <><p><VisibleText text={`Linear workspace ${done.workspaceName} was disconnected.`} /></p>{done.projects.length > 0 && <p>Projects that lost their Linear team: <VisibleText text={done.projects.join(", ")} />.</p>}</>;
   }} />}
   </div>}
  </>}
 </section>;
}

/** The Connections page's own section: GitHub, Slack and Linear for this company. `role` is the person's company role (Code's, via the admin area). */
export function CompanyConnections({ role }: { role: Role }) {
 return <section className="rv-connect-settings" aria-labelledby="rv-company-connections" data-testid="company-connections">
  <h2 id="rv-company-connections">Your company's connections</h2>
  <p>Company owners and admins connect. Only a company owner can disconnect, after confirming it's them.</p>
  <p data-testid="connections-bridge">These connect the company, for everyone in it. Your own sign-in methods and your Slack link are yours alone: they are in <Link to="/app/account">Account</Link>.</p>
  <GithubConnections role={role} />
  <SlackConnection role={role} />
  <LinearConnection role={role} />
  {/* Every other source Code lists (Jira first): one card each, drawn from its manifest and live status. Slack and Linear keep the rows above. */}
  <GenericConnections role={role} />
 </section>;
}
