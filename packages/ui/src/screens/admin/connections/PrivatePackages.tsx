// "Private packages" on Admin, Connections (PKG-TOKEN-UI, owner 2026-11-29): a company owner or admin connects the tokens Rovara's task machines use to install the company's private packages: one per registry
// (GitHub Packages' npm and Maven registries and npmjs.com, and, PRIVATE-REGISTRIES 2026-12-12, a Maven repository or Python package index the company runs itself, by its https address), each with its scopes, a Replace and a Remove, and an
// "Add another registry" row (the mock's). The same panel is the card on the project's Environment page (PackageTokenInline).
// The page that draws it decides who sees it (a member is never offered it); Cloud and Code decide again. Code keeps each token and never answers it: the card shows only who connected it, when, and the scopes.
// The token is typed or pasted into a password box, goes out in ONE request and is gone from the page after it, whatever the answer. Code's refusal words are shown as Code gave them (see packageTokenWords).
import { useEffect, useRef, useState } from "react";
import { Alert, Anchor, Badge, Button, Card, Group, List, NativeSelect, Stack, TagsInput, Text, TextInput, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppOrgMembersResponseReaderSchema, PACKAGE_CUSTOM_KINDS, PACKAGE_CUSTOM_MAX, PACKAGE_CUSTOM_TOKEN, PACKAGE_REGISTRIES, PACKAGE_TOKEN_GITHUB_URL, PACKAGE_TOKEN_MIN_LENGTH, PACKAGE_TOKEN_NPM_URL, PACKAGE_USERNAME, packageFormatOf, packageRegistryOf, packageScopeSchemaOf, type PackageFormat } from "@agentx/contracts/web";
import { createPackageTokensApi, packageTokenWords, packageTokensAbsent, packageTokensKey, usePackageTokensApi, type PackageTokenStatus } from "../../../api/package-tokens.js";
import { useAppHost } from "../../../host.js";
import { ApiError } from "../../../api/errors.js";
import { createApiClient } from "../../../api/client.js";
import { viewerTime } from "../../../design/viewer-time.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useAdminContext } from "../AdminLayout.js";

const when = (at: string | undefined) => { const date = at === undefined ? undefined : new Date(at); return date === undefined || Number.isNaN(date.getTime()) ? "at an unknown time" : `on ${viewerTime(date, { dateStyle: "medium" })}`; };
const SCOPE_HINTS: Record<PackageFormat, string> = {
 npm: "An npm scope starts with @ and is lower case, for example @your-org.",
 maven: PACKAGE_CUSTOM_KINDS[0].scopeHint,
 pypi: PACKAGE_CUSTOM_KINDS[1].scopeHint,
};
const SAVED = "Token saved. Rovara keeps it safe and does not show it again.";
const REMOVED = "Token removed. Rovara no longer uses it.";
const TOKEN_HINTS: Record<string, string> = { "npm.pkg.github.com": "That doesn't look like a GitHub token. Paste the whole token, with no spaces.", "maven.pkg.github.com": "That doesn't look like a GitHub token. Paste the whole token, with no spaces.", "registry.npmjs.org": "That doesn't look like an npm token. Paste the whole token, with no spaces." };
const CUSTOM_TOKEN_HINT = "Rovara can use a token made of letters, numbers and . _ ~ + / = - only. Paste the whole token, with no spaces.";
const USERNAME_HINT = "A user name has letters, numbers and . _ ~ @ - only.";
const ADDRESS_HINT = "Give the registry's public https address, for example https://nexus.example.com/repository/maven-releases.";
const GITHUB_MAVEN = "maven.pkg.github.com";
const GITHUB_MAVEN_ADDRESS = "https://maven.pkg.github.com/";
/** A line is one registry: a fixed host by its host, a registry the company runs by its format and host (one host may serve both a Maven and a Python registry). */
export const lineKey = (line: PackageTokenStatus): string => (packageRegistryOf(line.host) !== undefined ? line.host : `${packageFormatOf(line)}:${line.host}`);
const customKindOf = (format: PackageFormat) => PACKAGE_CUSTOM_KINDS.find((kind) => kind.format === format);
const registryName = (line: PackageTokenStatus) => packageRegistryOf(line.host)?.name ?? `${customKindOf(packageFormatOf(line))?.name ?? "Registry"} at ${line.host}`;
const scopesLabel = (format: PackageFormat) => (format === "maven" ? "Maven groupIds" : format === "pypi" ? "Python packages" : "npm scopes");
const isCustom = (line: PackageTokenStatus) => packageRegistryOf(line.host) === undefined;

/** One line per registry Rovara can hold a token for at a fixed host, in the page's order (a host Code does not list, an older Code, reads as not connected), then the registries the company runs itself that Code lists. */
export const linesOf = (registries: readonly PackageTokenStatus[]): PackageTokenStatus[] => [
 ...PACKAGE_REGISTRIES.map(({ host }) => registries.find((one) => one.host === host) ?? { host, state: "not_set" as const, revision: 0, scopes: [] }),
 ...registries.filter((one) => isCustom(one) && one.state !== "not_set"),
];
const withLine = (lines: readonly PackageTokenStatus[] | undefined, status: PackageTokenStatus) => linesOf([...(lines ?? []).filter((one) => lineKey(one) !== lineKey(status)), status]);

/** What one form adds a registry as: a fixed host's line, or a registry the company runs itself (`custom`: its format; the line is blank until the person gives the address). */
export interface RegistryChoice { id: string; line: PackageTokenStatus; custom?: PackageFormat }

function GithubSteps({ format, connected }: { format: PackageFormat; connected: boolean }) {
 const maven = format === "maven", what = maven ? "Maven" : "npm";
 return <Stack gap="xs" data-testid="private-packages-steps">
  <Text>This is a GitHub token that can only read your private packages. Rovara's task machines use it to install the private {what} packages your projects depend on. It can't change anything on GitHub. Rovara refuses a token that can do more than read packages.</Text>
  <Text>Ask someone whose GitHub account can see those packages to make it. A machine user for your company is best, so the token keeps working when people leave.</Text>
  <List type="ordered" spacing="xs" withPadding>
   <List.Item>In GitHub, open Settings, then Developer settings, then Personal access tokens, then Tokens (classic).</List.Item>
   <List.Item>Choose Generate new token, then Generate new token (classic).</List.Item>
   <List.Item>Name it (for example "Rovara packages") and set an expiry. When it expires, replace it here.</List.Item>
   <List.Item>Tick only <b>read:packages</b>. Leave everything else unticked.</List.Item>
   <List.Item>Choose Generate token and copy it. GitHub shows it once.</List.Item>
   <List.Item>If your packages belong to an organization that uses single sign-on, choose Configure SSO next to the token and authorize that organization.</List.Item>
   {maven
    ? <List.Item>Paste it below with the GitHub user name it belongs to, the repository's address ({GITHUB_MAVEN_ADDRESS}your-org/your-repository) and the Maven groupId your packages use (for example com.your-org), and choose {connected ? "Replace token" : "Connect"}.</List.Item>
    : <List.Item>Paste it below, with the npm scope your packages use (for example @your-org), and choose {connected ? "Replace token" : "Connect"}.</List.Item>}
  </List>
  <Text>Shortcut: <Anchor href={PACKAGE_TOKEN_GITHUB_URL} target="_blank" rel="noopener noreferrer">open GitHub's token page with the name and scope filled in</Anchor>. If GitHub doesn't fill them in, follow the steps above.</Text>
  <Text>GitHub's {what} registry needs a classic token. Fine-grained tokens don't work there.</Text>
  {maven && <Text>GitHub Packages keeps each Maven package under one repository, so Rovara holds one repository address here. Add the others as Maven repositories you run yourself.</Text>}
  <Text>Without a token, tasks still run. They just can't install private packages, and the task says so.</Text>
 </Stack>;
}

function OwnRegistrySteps({ format }: { format: PackageFormat }) {
 const maven = format === "maven", kind = customKindOf(format);
 return <Stack gap="xs" data-testid="private-packages-steps">
  <Text>This is a token (or password) that can only read packages from your own {maven ? "Maven repository" : "Python package index"}, for example Nexus, Artifactory, GitLab or AWS CodeArtifact. Rovara's task machines use it to install the private {maven ? "Maven" : "Python"} packages your projects depend on. Make it read-only, so it can't change anything.</Text>
  <List type="ordered" spacing="xs" withPadding>
   <List.Item>In your registry, make a read-only user or access token for Rovara. A machine user for your company is best, so it keeps working when people leave.</List.Item>
   <List.Item>Paste the registry's public https address below. {kind?.addressHint}.</List.Item>
   <List.Item>{maven ? "Give the user name the registry takes with the token. Leave it empty if the registry takes the token as a bearer token." : "Give the user name the index takes with the token. Leave it empty if the token is a PyPI-style token: Rovara then uses __token__."}</List.Item>
   <List.Item>Add the {maven ? "groupIds (for example com.your-org) whose packages this repository serves" : "package names this index serves (for example acme-core)"}. {maven ? "Rovara checks after each install that these groups came from this repository and from nowhere else." : "Rovara downloads these names from this index only, and every other name from pypi.org only, so a public package can never stand in for a private one."}</List.Item>
   <List.Item>Paste the token and choose Connect.</List.Item>
  </List>
  <Text>The address must be a public one. Rovara's task machines can only reach sites on an allowed list; if your address is not on it, ask whoever runs your Rovara install to allow it. The card tells you if it is not.</Text>
  <Text>Without a token, tasks still run. They just can't install private packages, and the task says so.</Text>
 </Stack>;
}

export function Instructions({ host, connected, format }: { host: string; connected: boolean; format?: PackageFormat | undefined }) {
 if (host === "registry.npmjs.org") return <Stack gap="xs" data-testid="private-packages-steps">
  <Text>This is an npm access token that can only read your private packages. Rovara's task machines use it to install the private npm packages your projects depend on from npmjs.com. Make it read-only, so it can't change anything on npm.</Text>
  <Text>Ask someone whose npm account can see those packages to make it. A machine user for your company is best, so the token keeps working when people leave.</Text>
  <List type="ordered" spacing="xs" withPadding>
   <List.Item>On npmjs.com, open your profile menu, then Access Tokens.</List.Item>
   <List.Item>Choose Generate New Token, then Granular Access Token.</List.Item>
   <List.Item>Name it (for example "Rovara packages") and set an expiry. When it expires, replace it here.</List.Item>
   <List.Item>Under Packages and scopes, choose <b>Read-only</b> and pick your organization's scope. Leave Organizations on No access.</List.Item>
   <List.Item>Choose Generate Token and copy it. npm shows it once.</List.Item>
   <List.Item>Paste it below, with the npm scope your packages use (for example @your-org), and choose {connected ? "Replace token" : "Connect"}.</List.Item>
  </List>
  <Text>Shortcut: <Anchor href={PACKAGE_TOKEN_NPM_URL} target="_blank" rel="noopener noreferrer">open npm's guide to access tokens</Anchor>.</Text>
  <Text>An npm automation token also works, but it can publish packages. Rovara can't check what an npm token may do, so use a read-only granular token.</Text>
  <Text>Without a token, tasks still run. They just can't install private packages, and the task says so.</Text>
 </Stack>;
 if (packageRegistryOf(host) === undefined) return <OwnRegistrySteps format={format ?? "maven"} />;
 return <GithubSteps format={packageRegistryOf(host)?.format ?? "npm"} connected={connected} />;
}

/** The body of a connect, from what the form holds; or the sentence that says what to fix. */
function connectBody(input: { line: PackageTokenStatus; format: PackageFormat; custom: boolean; address: string; username: string; scopes: string[]; token: string; requestId: string }):
 { body: Parameters<ReturnType<typeof usePackageTokensApi>["connect"]>[0] } | { problem: string } {
 const { line, format, custom, scopes, token, requestId } = input;
 if (scopes.length === 0 || !scopes.every((scope) => packageScopeSchemaOf(format).safeParse(scope).success) || new Set(scopes.map((scope) => (format === "pypi" ? scope.toLowerCase().replace(/[-_.]+/gu, "-") : scope))).size !== scopes.length) return { problem: SCOPE_HINTS[format] };
 const value = token.trim();
 if (value.length < PACKAGE_TOKEN_MIN_LENGTH || /\s/u.test(value)) return { problem: TOKEN_HINTS[line.host] ?? (custom ? CUSTOM_TOKEN_HINT : TOKEN_HINTS["npm.pkg.github.com"]!) };
 if (format === "npm") return { body: { requestId, expectedRevision: line.revision, host: line.host, scopes, token: value } };
 if (custom && !PACKAGE_CUSTOM_TOKEN.test(value)) return { problem: CUSTOM_TOKEN_HINT };
 let url: URL;
 try { url = new URL(input.address.trim()); } catch { return { problem: ADDRESS_HINT }; }
 if (url.protocol !== "https:" || url.hostname === "" || (!custom && url.hostname !== GITHUB_MAVEN) || (line.host !== "" && url.hostname !== line.host)) return { problem: custom ? ADDRESS_HINT : `GitHub Packages' Maven address is ${GITHUB_MAVEN_ADDRESS}your-org/your-repository.` };
 const username = input.username.trim();
 if (username !== "" && !PACKAGE_USERNAME.test(username)) return { problem: USERNAME_HINT };
 if (!custom && username === "") return { problem: "GitHub Packages' Maven registry needs your GitHub user name beside the token." };
 return { body: { requestId, expectedRevision: line.revision, host: url.hostname, format, url: input.address.trim(), scopes, token: value, ...(username === "" ? {} : { username }) } };
}

export function TokenForm({ line, label, custom, onDone, onFailed, onCancel }: { line: PackageTokenStatus; label: "Connect" | "Replace token"; custom?: PackageFormat | undefined; onDone: (status: PackageTokenStatus) => void; onFailed: (error: unknown) => void; onCancel?: (() => void) | undefined }) {
 const api = usePackageTokensApi();
 const format = custom ?? packageFormatOf(line), own = custom !== undefined || isCustom(line);
 const [token, setToken] = useState(""), [scopes, setScopes] = useState<string[]>(line.state !== "not_set" ? line.scopes : []), [search, setSearch] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>();
 const [address, setAddress] = useState(line.url ?? (line.host === GITHUB_MAVEN ? GITHUB_MAVEN_ADDRESS : "")), [username, setUsername] = useState("");
 const requestId = useRef<string | undefined>(undefined);
 const tokenLabel = packageRegistryOf(line.host)?.tokenLabel ?? "Token";
 const fixedAddress = line.state !== "not_set" && line.url !== undefined;
 async function submit() {
  const typed = search.trim() === "" ? [] : [search.trim()];
  const id = requestId.current ?? crypto.randomUUID();
  const made = connectBody({ line, format, custom: own, address, username, scopes: [...scopes, ...typed], token, requestId: id });
  if ("problem" in made) { setProblem(made.problem); return; }
  setProblem(undefined); setBusy(true);
  requestId.current = id;
  // The value leaves this component's state before the request answers: whatever happens next, the page no longer holds it.
  setToken(""); setUsername("");
  try {
   const status = await api.connect(made.body);
   requestId.current = undefined; setSearch(""); onDone(status);
  } catch (caught) { requestId.current = undefined; setProblem(packageTokenWords(caught, made.body.token)); onFailed(caught); }
  finally { setBusy(false); }
 }
 return <form data-testid="private-packages-form" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
  <Stack gap="sm">
   {format !== "npm" && <TextInput label="Registry address" value={address} onChange={(event) => { setAddress(event.currentTarget.value); }} disabled={fixedAddress} spellCheck={false} autoComplete="off"
    description={own ? customKindOf(format)?.addressHint : `GitHub Packages keeps each Maven package under one repository: ${GITHUB_MAVEN_ADDRESS}your-org/your-repository`} />}
   {format !== "npm" && <TextInput label={own ? "User name (optional)" : "GitHub user name"} value={username} onChange={(event) => { setUsername(event.currentTarget.value); }} autoComplete="off" spellCheck={false} data-1p-ignore data-lpignore="true" data-form-type="other"
    description={own ? (format === "maven" ? "Leave empty if the repository takes the token as a bearer token." : "Leave empty for a PyPI-style token (Rovara then uses __token__).") : "The GitHub user the token belongs to."} />}
   <TextInput label={tokenLabel} type="password" value={token} onChange={(event) => { setToken(event.currentTarget.value); }} autoComplete="new-password" spellCheck={false} data-1p-ignore data-lpignore="true" data-form-type="other" description="Pasted once. Rovara never shows it again." />
   <TagsInput label={scopesLabel(format)} placeholder={format === "maven" ? "com.your-org" : format === "pypi" ? "acme-core" : "@your-org"} description={`${SCOPE_HINTS[format]} Press Enter after each one.`} value={scopes} onChange={setScopes} searchValue={search} onSearchChange={setSearch} splitChars={[",", " "]} />
   {problem !== undefined && <Alert color="red" role="alert" data-testid="private-packages-error"><VisibleText text={problem} /></Alert>}
   <Group><Button type="submit" loading={busy}>{label}</Button>{onCancel !== undefined && <Button variant="default" disabled={busy} onClick={onCancel}>Cancel</Button>}</Group>
  </Stack>
 </form>;
}

/** One stored registry: who connected it and when, its scopes, and Replace and Remove. */
function Connected({ line, who, canAct, onChanged, onFailed }: { line: PackageTokenStatus; who: string; canAct: boolean; onChanged: (status: PackageTokenStatus, said: string) => void; onFailed: (error: unknown) => void }) {
 const api = usePackageTokensApi();
 const [mode, setMode] = useState<"idle" | "replace" | "remove">("idle"), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 const removing = line.state === "being_removed", name = registryName(line), format = packageFormatOf(line);
 const badge = line.state === "set" ? { label: "Connected", color: "green" } : { label: "Being removed", color: "yellow" };
 const where = line.host === "registry.npmjs.org" ? "revoke it on npmjs.com (Access Tokens)" : isCustom(line) ? "revoke it in your registry" : "delete it in GitHub (Settings, Developer settings, Personal access tokens)";
 async function remove() {
  setBusy(true); setError(undefined);
  try { onChanged(await api.remove({ requestId: crypto.randomUUID(), expectedRevision: line.revision, host: line.host, ...(isCustom(line) && format !== "npm" ? { format } : {}) }), REMOVED); setMode("idle"); }
  catch (caught) { setError(packageTokenWords(caught)); onFailed(caught); }
  finally { setBusy(false); }
 }
 return <Stack gap="sm" role="group" aria-label={name} data-testid={`private-packages-row-${lineKey(line)}`}>
  <Stack gap={2}>
   <Group gap="xs"><Text fw={600}>{name}</Text><Badge color={badge.color} variant="light" data-testid="private-packages-state">{badge.label}</Badge></Group>
   <Text>Registry: <b>{line.host}</b></Text>
   {line.url !== undefined && <Text>Address: <b><VisibleText text={line.url} /></b></Text>}
   <Text>{scopesLabel(format)}: <b><VisibleText text={line.scopes.join(", ")} /></b></Text>
   <Text data-testid="private-packages-by">Connected by <VisibleText text={who} /> {when(line.setAt)}.</Text>
   {line.needsAllow === true && <Alert color="yellow" role="note" data-testid="private-packages-needs-allow">Rovara's task machines can only reach sites on an allowed list, and {line.host} is not on the built-in one. Ask whoever runs your Rovara install to allow {line.host}, or installs from this registry will fail and the task will say so.</Alert>}
   {removing && <Text data-testid="private-packages-removing">Rovara no longer uses this token and deletes it after a 7 day safety window{line.removedAt === undefined ? "" : `, which began ${when(line.removedAt)}`}. You can connect a new token now.</Text>}
  </Stack>
  {!removing && canAct && mode === "idle" && <Group><Button onClick={() => { setMode("replace"); }}>Replace</Button><Button variant="outline" color="red" onClick={() => { setMode("remove"); }}>Remove</Button></Group>}
  {mode === "remove" && <Alert color="red" title={`Remove the ${name} token?`} data-testid="private-packages-remove-confirm"><Stack gap="xs"><Text>Rovara stops using it right away. Tasks can't install your private packages from {name} until a new token is connected. Rovara deletes the token after 7 days. If the token may have leaked, also {where}.</Text>
   <Group><Button color="red" loading={busy} onClick={() => { void remove(); }}>Remove token</Button><Button variant="default" disabled={busy} onClick={() => { setMode("idle"); setError(undefined); }}>Cancel</Button></Group></Stack></Alert>}
  {error !== undefined && <Alert color="red" role="alert"><VisibleText text={error} /></Alert>}
  {removing && canAct && <><Instructions host={line.host} format={format} connected={false} /><TokenForm line={line} label="Connect" onFailed={onFailed} onDone={(status) => { onChanged(status, SAVED); }} /></>}
  {mode === "replace" && <><Instructions host={line.host} format={format} connected /><TokenForm line={line} label="Replace token" onFailed={onFailed} onCancel={() => { setMode("idle"); }} onDone={(status) => { setMode("idle"); onChanged(status, SAVED); }} /></>}
 </Stack>;
}

/** The registry picker, the steps for it and its token form: for a registry that is not connected yet. `options` are what can still be added. */
function AddRegistry({ options, onDone, onFailed, onCancel }: { options: readonly RegistryChoice[]; onDone: (status: PackageTokenStatus) => void; onFailed: (error: unknown) => void; onCancel?: (() => void) | undefined }) {
 const [picked, setPicked] = useState(options[0]?.id);
 const choice = options.find((one) => one.id === picked) ?? options[0];
 if (choice === undefined) return null;
 const label = (one: RegistryChoice) => (one.custom === undefined ? registryName(one.line) : `${customKindOf(one.custom)?.name ?? "Registry"} you run yourself`);
 return <Stack gap="sm" data-testid="private-packages-add">
  {options.length > 1
   ? <NativeSelect label="Registry" description="Where your private packages come from." data={options.map((one) => ({ value: one.id, label: label(one) }))} value={choice.id} onChange={(event) => { setPicked(event.currentTarget.value); }} />
   : <Text>Registry: <b>{label(choice)}</b></Text>}
  <Instructions host={choice.line.host} format={choice.custom ?? packageFormatOf(choice.line)} connected={false} />
  <TokenForm key={choice.id} line={choice.line} custom={choice.custom} label="Connect" onFailed={onFailed} onDone={onDone} onCancel={onCancel} />
 </Stack>;
}

/** The stored registries (each with Replace and Remove), then "Add another registry" while a registry can still be added. With none stored, the picker and form are drawn at once. */
export function RegistriesPanel({ lines, who, onChanged, onFailed }: { lines: readonly PackageTokenStatus[]; who: (line: PackageTokenStatus) => string; onChanged: (status: PackageTokenStatus, said: string) => void; onFailed: (error: unknown) => void }) {
 const [adding, setAdding] = useState(false);
 const stored = lines.filter((one) => one.state !== "not_set");
 const ownHeld = stored.filter(isCustom).length;
 // What can still be added: the fixed hosts with no token, then a Maven repository or Python index of the company's own (a few at most).
 const options: RegistryChoice[] = [
  ...lines.filter((one) => one.state === "not_set" && !isCustom(one)).map((line) => ({ id: line.host, line })),
  ...(ownHeld < PACKAGE_CUSTOM_MAX ? PACKAGE_CUSTOM_KINDS.map((kind) => ({ id: `own:${kind.format}`, line: { host: "", format: kind.format, state: "not_set" as const, revision: 0, scopes: [] }, custom: kind.format })) : []),
 ];
 return <Stack gap="md">
  {stored.map((line) => <Connected key={`${lineKey(line)}:${String(line.revision)}:${line.state}`} line={line} who={who(line)} canAct onChanged={onChanged} onFailed={onFailed} />)}
  {stored.length === 0 ? <AddRegistry options={options} onFailed={onFailed} onDone={(status) => { onChanged(status, SAVED); }} />
   : options.length > 0 && <Stack gap="xs">
    <Button variant="subtle" size="compact-sm" style={{ alignSelf: "flex-start" }} aria-expanded={adding} data-testid="private-packages-add-toggle" onClick={() => { setAdding(!adding); }}>{adding ? "Close" : "Add another registry"}</Button>
    {adding && <AddRegistry options={options} onFailed={onFailed} onCancel={() => { setAdding(false); }} onDone={(status) => { setAdding(false); onChanged(status, SAVED); }} />}
   </Stack>}
 </Stack>;
}

/** The card. Draws nothing for a member (the page decides, and this checks again). */
export function PrivatePackages() {
 const { orgId, developerId, role } = useAdminContext();
 const host = useAppHost(), query = useQueryClient();
 const admin = role === "owner" || role === "admin";
 const key = packageTokensKey([orgId, developerId, role]);
 const read = useQuery({ queryKey: key, queryFn: async () => linesOf((await createPackageTokensApi(host).read()).registries), enabled: admin, retry: false, gcTime: 0, refetchOnWindowFocus: false });
 const lines = read.data;
 const anyStored = lines?.some((one) => one.state !== "not_set") === true;
 const names = useQuery({ queryKey: [...key, "names"], enabled: admin && anyStored, retry: false, gcTime: 0, refetchOnWindowFocus: false, queryFn: async () => (await createApiClient(host).get("/v1/app/org/members", AppOrgMembersResponseReaderSchema)).members });
 const [said, setSaid] = useState<string>(), [stale, setStale] = useState(false), result = useRef<HTMLDivElement>(null);
 useEffect(() => { if (said !== undefined) result.current?.focus(); }, [said]);
 if (!admin) return null;
 const frame = (children: React.ReactNode) => <Card id="private-packages" component="section" withBorder padding="md" mt="lg" data-testid="private-packages" aria-labelledby="private-packages-title">
  <Stack gap="sm"><Title order={2} size="h3" id="private-packages-title">Private packages</Title>{children}</Stack></Card>;
 if (read.isPending) return frame(<Text c="dimmed">Checking private packages…</Text>);
 if (read.isError) return frame(packageTokensAbsent(read.error) ? <Text data-testid="private-packages-absent">{packageTokenWords(read.error)}</Text> : <><Text role="alert" data-testid="private-packages-unreadable"><VisibleText text={packageTokenWords(read.error)} /></Text><Group><Button variant="default" onClick={() => { void read.refetch(); }}>Try again</Button></Group></>);
 if (lines === undefined) return null;
 // A stale answer or an unknown outcome: read Code's state again (nothing is resent; the token is already gone from the page).
 const failed = (error: unknown) => { if (error instanceof ApiError && (error.code === "CHANGE_STALE" || error.status >= 500)) { setStale(true); void query.invalidateQueries({ queryKey: key }); } };
 const changed = (status: PackageTokenStatus, message: string) => { query.setQueryData(key, withLine(lines, status)); setStale(false); setSaid(message); };
 const who = (line: PackageTokenStatus) => (line.setBy === undefined ? undefined : names.data?.find((member) => member.developerId === line.setBy)?.name) ?? (line.setBy === developerId ? "you" : "a company admin");
 return frame(<>
  {!anyStored && <Group gap="xs"><Badge color="gray" variant="light" data-testid="private-packages-state">Not connected</Badge></Group>}
  {stale && <Alert color="yellow" role="note" data-testid="private-packages-stale">That didn't go through, and the card was out of date. It now shows the current state.</Alert>}
  {said !== undefined && <Alert color="green" role="status" tabIndex={-1} ref={result} data-testid="private-packages-said"><VisibleText text={said} /></Alert>}
  <RegistriesPanel lines={lines} who={who} onChanged={changed} onFailed={failed} />
 </>);
}

/**
 * The same registries panel on the Get ready page (owner 2026-11-30): a repository that waits for a package token lets a company owner or admin add it right there. It is the SAME panel, route and store as
 * Admin, Connections, Private packages (no second one): it reads the lines, shows the stored registries with Replace and Remove, the steps and the form, and tells the page when a token was saved. A member never reaches it (the page decides, and this checks again).
 */
export function PackageTokenInline({ developerId, role, onSaved }: { developerId: string; role: string | undefined; onSaved: () => void }) {
 const host = useAppHost(), query = useQueryClient();
 const admin = role === "owner" || role === "admin";
 const key = packageTokensKey(["inline", developerId, role ?? ""]);
 const read = useQuery({ queryKey: key, queryFn: async () => linesOf((await createPackageTokensApi(host).read()).registries), enabled: admin, retry: false, gcTime: 0, refetchOnWindowFocus: false });
 const [said, setSaid] = useState<string>();
 if (!admin) return null;
 if (read.isPending) return <Text c="dimmed" size="sm">Checking private packages…</Text>;
 if (read.isError) return <Text role="alert" size="sm" data-testid="package-token-inline-unreadable"><VisibleText text={packageTokenWords(read.error)} /></Text>;
 const lines = read.data;
 return <Stack gap="xs" data-testid="package-token-inline">
  {said !== undefined && <Alert color="green" role="status" data-testid="package-token-inline-saved"><VisibleText text={said} /></Alert>}
  <RegistriesPanel lines={lines} who={(line) => (line.setBy === developerId ? "you" : "a company admin")}
   onFailed={(error) => { if (error instanceof ApiError && (error.code === "CHANGE_STALE" || error.status >= 500)) void query.invalidateQueries({ queryKey: key }); }}
   onChanged={(status, message) => { query.setQueryData(key, withLine(lines, status)); setSaid(message); void query.invalidateQueries({ queryKey: ["admin", "private-packages"] }); if (status.state === "set") onSaved(); }} />
 </Stack>;
}
