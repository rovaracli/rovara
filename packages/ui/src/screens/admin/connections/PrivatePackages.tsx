// "Private packages" on Admin, Connections (PKG-TOKEN-UI, owner 2026-11-29): a company owner or admin connects the one GitHub token Rovara's task machines use to install the company's private npm packages.
// The page that draws it decides who sees it (a member is never offered it); Cloud and Code decide again. Code keeps the token and never answers it: this card shows only who connected it, when, and the scopes.
// The token is typed or pasted into a password box, goes out in ONE request and is gone from the page after it, whatever the answer. Code's refusal words are shown as Code gave them (see packageTokenWords).
import { useEffect, useRef, useState } from "react";
import { Alert, Anchor, Badge, Button, Card, Group, List, Stack, TagsInput, Text, TextInput, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppOrgMembersResponseReaderSchema, PACKAGE_REGISTRY_HOST, PACKAGE_TOKEN_GITHUB_URL, PACKAGE_TOKEN_MIN_LENGTH, PackageScopeSchema } from "@agentx/contracts/web";
import { createPackageTokensApi, packageTokenWords, packageTokensAbsent, packageTokensKey, usePackageTokensApi, type PackageTokenStatus } from "../../../api/package-tokens.js";
import { useAppHost } from "../../../host.js";
import { ApiError } from "../../../api/errors.js";
import { createApiClient } from "../../../api/client.js";
import { viewerTime } from "../../../design/viewer-time.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useAdminContext } from "../AdminLayout.js";

const when = (at: string | undefined) => { const date = at === undefined ? undefined : new Date(at); return date === undefined || Number.isNaN(date.getTime()) ? "at an unknown time" : `on ${viewerTime(date, { dateStyle: "medium" })}`; };
const SCOPE_HINT = "An npm scope starts with @ and is lower case, for example @your-org.";
const SAVED = "Token saved. Rovara keeps it safe and does not show it again.";
const TOKEN_HINT = "That doesn't look like a GitHub token. Paste the whole token, with no spaces.";

export function Instructions({ connected }: { connected: boolean }) {
 return <Stack gap="xs" data-testid="private-packages-steps">
  <Text>This is a GitHub token that can only read your private packages. Rovara's task machines use it to install the private npm packages your projects depend on. It can't change anything on GitHub. Rovara refuses a token that can do more than read packages.</Text>
  <Text>Ask someone whose GitHub account can see those packages to make it. A machine user for your company is best, so the token keeps working when people leave.</Text>
  <List type="ordered" spacing="xs" withPadding>
   <List.Item>In GitHub, open Settings, then Developer settings, then Personal access tokens, then Tokens (classic).</List.Item>
   <List.Item>Choose Generate new token, then Generate new token (classic).</List.Item>
   <List.Item>Name it (for example "Rovara packages") and set an expiry. When it expires, replace it here.</List.Item>
   <List.Item>Tick only <b>read:packages</b>. Leave everything else unticked.</List.Item>
   <List.Item>Choose Generate token and copy it. GitHub shows it once.</List.Item>
   <List.Item>If your packages belong to an organization that uses single sign-on, choose Configure SSO next to the token and authorize that organization.</List.Item>
   <List.Item>Paste it below, with the npm scope your packages use (for example @your-org), and choose {connected ? "Replace token" : "Connect"}.</List.Item>
  </List>
  <Text>Shortcut: <Anchor href={PACKAGE_TOKEN_GITHUB_URL} target="_blank" rel="noopener noreferrer">open GitHub's token page with the name and scope filled in</Anchor>. If GitHub doesn't fill them in, follow the steps above.</Text>
  <Text>GitHub's npm registry needs a classic token. Fine-grained tokens don't work there.</Text>
  <Text>Without a token, tasks still run. They just can't install private packages, and the task says so.</Text>
 </Stack>;
}

export function TokenForm({ line, label, onDone, onFailed, onCancel }: { line: PackageTokenStatus; label: "Connect" | "Replace token"; onDone: (status: PackageTokenStatus) => void; onFailed: (error: unknown) => void; onCancel?: (() => void) | undefined }) {
 const api = usePackageTokensApi();
 const [token, setToken] = useState(""), [scopes, setScopes] = useState<string[]>(line.state !== "not_set" ? line.scopes : []), [search, setSearch] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>();
 const requestId = useRef<string | undefined>(undefined);
 async function submit() {
  const typed = search.trim() === "" ? [] : [search.trim()];
  const all = [...scopes, ...typed];
  if (all.length === 0 || !all.every((scope) => PackageScopeSchema.safeParse(scope).success) || new Set(all).size !== all.length) { setProblem(SCOPE_HINT); return; }
  const value = token.trim();
  if (value.length < PACKAGE_TOKEN_MIN_LENGTH || /\s/u.test(value)) { setProblem(TOKEN_HINT); return; }
  setProblem(undefined); setBusy(true);
  const id = requestId.current ?? crypto.randomUUID();
  requestId.current = id;
  // The value leaves this component's state before the request answers: whatever happens next, the page no longer holds it.
  setToken("");
  try {
   const status = await api.connect({ requestId: id, expectedRevision: line.revision, host: PACKAGE_REGISTRY_HOST, scopes: all, token: value });
   requestId.current = undefined; setSearch(""); onDone(status);
  } catch (caught) { requestId.current = undefined; setProblem(packageTokenWords(caught, value)); onFailed(caught); }
  finally { setBusy(false); }
 }
 return <form data-testid="private-packages-form" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
  <Stack gap="sm">
   <TextInput label="GitHub token" type="password" value={token} onChange={(event) => { setToken(event.currentTarget.value); }} autoComplete="new-password" spellCheck={false} data-1p-ignore data-lpignore="true" data-form-type="other" description="Pasted once. Rovara never shows it again." />
   <TagsInput label="npm scopes" placeholder="@your-org" description="The npm scopes your private packages use. Press Enter after each one." value={scopes} onChange={setScopes} searchValue={search} onSearchChange={setSearch} splitChars={[",", " "]} />
   {problem !== undefined && <Alert color="red" role="alert" data-testid="private-packages-error"><VisibleText text={problem} /></Alert>}
   <Group><Button type="submit" loading={busy}>{label}</Button>{onCancel !== undefined && <Button variant="default" disabled={busy} onClick={onCancel}>Cancel</Button>}</Group>
  </Stack>
 </form>;
}

function Connected({ line, who, canAct, onChanged, onFailed }: { line: PackageTokenStatus; who: string; canAct: boolean; onChanged: (status: PackageTokenStatus, said: string) => void; onFailed: (error: unknown) => void }) {
 const api = usePackageTokensApi();
 const [mode, setMode] = useState<"idle" | "replace" | "remove">("idle"), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 const removing = line.state === "being_removed";
 async function remove() {
  setBusy(true); setError(undefined);
  try { onChanged(await api.remove({ requestId: crypto.randomUUID(), expectedRevision: line.revision, host: line.host }), "Token removed. Rovara no longer uses it."); setMode("idle"); }
  catch (caught) { setError(packageTokenWords(caught)); onFailed(caught); }
  finally { setBusy(false); }
 }
 return <Stack gap="sm">
  <Stack gap={2}>
   <Text>Registry: <b>{line.host}</b></Text>
   <Text>Scopes: <b><VisibleText text={line.scopes.join(", ")} /></b></Text>
   <Text data-testid="private-packages-by">Connected by <VisibleText text={who} /> {when(line.setAt)}.</Text>
   {removing && <Text data-testid="private-packages-removing">Rovara no longer uses this token and deletes it after a 7 day safety window{line.removedAt === undefined ? "" : `, which began ${when(line.removedAt)}`}. You can connect a new token now.</Text>}
  </Stack>
  {!removing && canAct && mode === "idle" && <Group><Button onClick={() => { setMode("replace"); }}>Replace token</Button><Button variant="outline" color="red" onClick={() => { setMode("remove"); }}>Remove</Button></Group>}
  {mode === "remove" && <Alert color="red" title="Remove the token?" data-testid="private-packages-remove-confirm"><Stack gap="xs"><Text>Rovara stops using it right away. Tasks can't install your private packages until a new token is connected. Rovara deletes the token after 7 days. If the token may have leaked, also delete it in GitHub (Settings, Developer settings, Personal access tokens).</Text>
   <Group><Button color="red" loading={busy} onClick={() => { void remove(); }}>Remove token</Button><Button variant="default" disabled={busy} onClick={() => { setMode("idle"); setError(undefined); }}>Cancel</Button></Group></Stack></Alert>}
  {error !== undefined && <Alert color="red" role="alert"><VisibleText text={error} /></Alert>}
  {removing && canAct && <><Instructions connected={false} /><TokenForm line={line} label="Connect" onFailed={onFailed} onDone={(status) => { onChanged(status, SAVED); }} /></>}
  {mode === "replace" && <><Instructions connected /><TokenForm line={line} label="Replace token" onFailed={onFailed} onCancel={() => { setMode("idle"); }} onDone={(status) => { setMode("idle"); onChanged(status, SAVED); }} /></>}
 </Stack>;
}

/** The card. Draws nothing for a member (the page decides, and this checks again). */
export function PrivatePackages() {
 const { orgId, developerId, role } = useAdminContext();
 const host = useAppHost(), query = useQueryClient();
 const admin = role === "owner" || role === "admin";
 const key = packageTokensKey([orgId, developerId, role]);
 const read = useQuery({ queryKey: key, queryFn: async () => (await createPackageTokensApi(host).read()).registries.find((one) => one.host === PACKAGE_REGISTRY_HOST) ?? null, enabled: admin, retry: false, gcTime: 0, refetchOnWindowFocus: false });
 const line = read.data ?? undefined;
 const names = useQuery({ queryKey: [...key, "names"], enabled: admin && line !== undefined && line.state !== "not_set", retry: false, gcTime: 0, refetchOnWindowFocus: false, queryFn: async () => (await createApiClient(host).get("/v1/app/org/members", AppOrgMembersResponseReaderSchema)).members });
 const [said, setSaid] = useState<string>(), [stale, setStale] = useState(false), result = useRef<HTMLDivElement>(null);
 useEffect(() => { if (said !== undefined) result.current?.focus(); }, [said]);
 if (!admin) return null;
 const frame = (children: React.ReactNode) => <Card id="private-packages" component="section" withBorder padding="md" mt="lg" data-testid="private-packages" aria-labelledby="private-packages-title">
  <Stack gap="sm"><Title order={2} size="h3" id="private-packages-title">Private packages</Title>{children}</Stack></Card>;
 if (read.isPending) return frame(<Text c="dimmed">Checking private packages…</Text>);
 if (read.isError) return frame(packageTokensAbsent(read.error) ? <Text data-testid="private-packages-absent">{packageTokenWords(read.error)}</Text> : <><Text role="alert" data-testid="private-packages-unreadable"><VisibleText text={packageTokenWords(read.error)} /></Text><Group><Button variant="default" onClick={() => { void read.refetch(); }}>Try again</Button></Group></>);
 if (line === undefined) return null;
 const connected = line.state !== "not_set";
 // A stale answer or an unknown outcome: read Code's state again (nothing is resent; the token is already gone from the page).
 const failed = (error: unknown) => { if (error instanceof ApiError && (error.code === "CHANGE_STALE" || error.status >= 500)) { setStale(true); void query.invalidateQueries({ queryKey: key }); } };
 const changed = (status: PackageTokenStatus, message: string) => { query.setQueryData(key, status); setStale(false); setSaid(message); };
 const name = line.setBy === undefined ? undefined : names.data?.find((member) => member.developerId === line.setBy)?.name;
 const who = name ?? (line.setBy === developerId ? "you" : "a company admin");
 const badge = line.state === "set" ? { label: "Connected", color: "green" } : line.state === "being_removed" ? { label: "Being removed", color: "yellow" } : { label: "Not connected", color: "gray" };
 return frame(<>
  <Group gap="xs"><Badge color={badge.color} variant="light" data-testid="private-packages-state">{badge.label}</Badge></Group>
  {stale && <Alert color="yellow" role="note" data-testid="private-packages-stale">That didn't go through, and the card was out of date. It now shows the current state.</Alert>}
  {said !== undefined && <Alert color="green" role="status" tabIndex={-1} ref={result} data-testid="private-packages-said"><VisibleText text={said} /></Alert>}
  {connected ? <Connected key={`${String(line.revision)}:${line.state}`} line={line} who={who} canAct onChanged={changed} onFailed={failed} /> : <><Instructions connected={false} /><TokenForm key={String(line.revision)} line={line} label="Connect" onFailed={failed} onDone={(status) => { changed(status, SAVED); }} /></>}
 </>);
}

/**
 * The same token form on the Get ready page (owner 2026-11-30): a repository that waits for a package token lets a company owner or admin add it right there. It is the SAME form, route and store as
 * Admin, Connections, Private packages (no second one): it reads the one line, shows the steps and the form, and tells the page when the token was saved. A member never reaches it (the page decides, and this checks again).
 */
export function PackageTokenInline({ developerId, role, onSaved }: { developerId: string; role: string | undefined; onSaved: () => void }) {
 const host = useAppHost(), query = useQueryClient();
 const admin = role === "owner" || role === "admin";
 const key = packageTokensKey(["inline", developerId, role ?? ""]);
 const read = useQuery({ queryKey: key, queryFn: async () => (await createPackageTokensApi(host).read()).registries.find((one) => one.host === PACKAGE_REGISTRY_HOST) ?? null, enabled: admin, retry: false, gcTime: 0, refetchOnWindowFocus: false });
 const [said, setSaid] = useState<string>();
 if (!admin) return null;
 if (read.isPending) return <Text c="dimmed" size="sm">Checking private packages…</Text>;
 if (read.isError) return <Text role="alert" size="sm" data-testid="package-token-inline-unreadable"><VisibleText text={packageTokenWords(read.error)} /></Text>;
 const line = read.data ?? undefined;
 if (line === undefined) return null;
 if (said !== undefined) return <Alert color="green" role="status" data-testid="package-token-inline-saved"><VisibleText text={said} /></Alert>;
 return <Stack gap="xs" data-testid="package-token-inline">
  <Instructions connected={line.state === "set"} />
  <TokenForm key={String(line.revision)} line={line} label={line.state === "set" ? "Replace token" : "Connect"}
   onFailed={(error) => { if (error instanceof ApiError && (error.code === "CHANGE_STALE" || error.status >= 500)) void query.invalidateQueries({ queryKey: key }); }}
   onDone={() => { setSaid(SAVED); void query.invalidateQueries({ queryKey: ["admin", "private-packages"] }); onSaved(); }} />
 </Stack>;
}
