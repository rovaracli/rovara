// Guided onboarding PR 11 (design 3c, DEC 254k): a project's Slack channel. One component for the project checklist (optional row with "Set up later"; PR 9
// places it) and for Project settings (add, change, remove). Everything shown is read from Code's answers through Cloud: the channel link, the company's workspace.
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntegrationsApi } from "../../api/integrations.js";
import { Button } from "../../design/Button.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { Input, NativeSelect, Stack, TextInput } from "@mantine/core";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { useEnvironment } from "../../environment.js";
import { useSlackInstall } from "./SlackConnect.js";
import { readFailure } from "./read-failure.js";
import { channelLabel, rememberChannelName, useChannelNames } from "./channel-names.js";
import "./connect.css";

type Mode = "checklist" | "settings";
interface Props { project: string; mode: Mode; canEdit: boolean; skipped?: boolean; onSkip?: () => void; onUndoSkip?: () => void }

/** The state a checklist shows for this row: done (linked), optional (not linked), skipped (the caller's "Set up later"). */
export type SlackRowState = "done" | "optional" | "skipped";

/** The warning a shared channel shows before it can be linked (the company owner or admin's explicit opt-in). */
const SHARED_WARNING = "This channel is shared with people outside your company. They can read Rovara's replies here. Confirm to link it.";
const sharedLabel = " (shared with another company)";

/** "Shared channel. Confirmed by <name> on <date>." with whatever of the name and the date Code gave. */
function confirmedWords(who?: string, at?: string): string {
 const when = at === undefined || Number.isNaN(Date.parse(at)) ? undefined : new Date(at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
 return `Shared channel.${who === undefined && when === undefined ? "" : ` Confirmed${who === undefined ? "" : ` by ${who}`}${when === undefined ? "" : ` on ${when}`}.`}`;
}

/** A pasted channel id (C… or G…), or a Slack channel link (…/archives/C…): the id it names, else undefined. */
export function pastedChannelId(text: string): string | undefined {
 const value = text.trim();
 if (/^[CG][A-Z0-9]{2,31}$/u.test(value)) return value;
 return /^https:\/\/[^\s/]+\/archives\/([CG][A-Z0-9]{2,31})(?:[/?#]\S*)?$/u.exec(value)?.[1];
}

type Channel = { id: string; name: string; isPrivate: boolean; shared?: true | undefined; linked?: true | undefined; linkedProject?: string | undefined };
const otherProject = (channel: Channel, project: string) => channel.linked === true && channel.linkedProject !== project;
const optionOf = (channel: Channel, project: string) => ({ value: channel.id, label: `${channel.isPrivate ? "" : "#"}${channel.name}${channel.isPrivate ? " (private)" : ""}${channel.shared === true ? sharedLabel : ""}${otherProject(channel, project) ? ` (linked to ${channel.linkedProject ?? "another project"})` : ""}`, disabled: otherProject(channel, project) });

/** The `/rovara link` hint is shown only where that Slack command is installed (`host.environment().slackLinkCommand`); never promised where it is not. */
function ChannelPicker({ project, current, onDone, onCancel }: { project: string; current?: string; onDone: () => void; onCancel?: () => void }) {
 const slashLink = useEnvironment().slackLinkCommand;
 const api = useIntegrationsApi(), query = useQueryClient(), fieldId = useId();
 const [chosen, setChosen] = useState<string>(), [chosenShared, setChosenShared] = useState(false), [search, setSearch] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [invite, setInvite] = useState<{ id: string; message: string; confirmShared: boolean }>();
 // Pages are appended, never replaced. The list is dropped when the picker closes (gcTime 0) so a reopened picker shows each channel's current link.
 const pages = useInfiniteQuery({ queryKey: ["slack", "channels", project, "pages"], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam }) => api.slackChannels(project, pageParam), getNextPageParam: last => last.nextCursor, retry: false, gcTime: 0, refetchOnWindowFocus: false });
 const loaded = useMemo(() => { const seen = new Map<string, Channel>();for (const one of pages.data?.pages ?? []) for (const channel of one.channels) if (!seen.has(channel.id)) seen.set(channel.id, channel);return [...seen.values()]; }, [pages.data]);
 const needle = search.trim().replace(/^#/u, "").toLowerCase(), pasted = pastedChannelId(search);
 const shown = useMemo(() => needle === "" || pasted !== undefined ? loaded : loaded.filter(channel => channel.name.toLowerCase().includes(needle)), [loaded, needle, pasted]);
 const searching = needle !== "" && pasted === undefined, readPages = pages.data?.pages.length ?? 0, hasMore = pages.hasNextPage, fetching = pages.isFetchingNextPage, failedMore = pages.isFetchNextPageError, loadMore = pages.fetchNextPage;
 // A search keeps reading pages until one channel matches or the list ends (Code filters each Slack page, so a page may hold only a few channels, or none: the page count is what re-runs this).
 useEffect(() => { if (searching && shown.length === 0 && hasMore && !fetching && !failedMore) void loadMore(); }, [searching, shown.length, readPages, hasMore, fetching, failedMore, loadMore]);
 async function link(channelId: string, check: boolean, confirmShared = false) {
  setBusy(true);setError(undefined);
  try {
   const answer = await api.linkChannel(project, channelId, check, confirmShared);
   if (answer.status === "invite_needed") { setInvite({ id: channelId, message: answer.message, confirmShared });return; }
   if (typeof answer.channel.name === "string") rememberChannelName(query, project, channelId, answer.channel.name);
   setInvite(undefined);void query.invalidateQueries({ queryKey: ["slack", "project-channel", project] });onDone();
  } catch (e) { setError(e instanceof Error ? e.message : "Slack could not be checked just now; try again."); }
  finally { setBusy(false); }
 }
 if (pages.isPending) return <p>Loading channels…</p>;
 if (pages.isError && pages.data === undefined) return <><p data-testid="slack-channels-error"><VisibleText text={readFailure(pages.error, "Couldn't load Slack channels just now; try again.")} /></p><Button onClick={() => { void pages.refetch(); }}>Try again</Button></>;
 const value = chosen ?? current ?? "", options = shown.map(channel => optionOf(channel, project));
 // The chosen channel stays in the select while a search hides it, and a pasted id the list does not hold is shown as `#<id>` until the link answer names it.
 if (value !== "" && !options.some(option => option.value === value)) { const known = loaded.find(channel => channel.id === value);options.unshift(known === undefined ? { value, label: channelLabel(value, undefined), disabled: false } : optionOf(known, project)); }
 const pastedKnown = pasted === undefined ? undefined : loaded.find(channel => channel.id === pasted), pastedTaken = pastedKnown !== undefined && otherProject(pastedKnown, project);
 return <div className="rv-connect-picker" data-testid="slack-channel-picker">
  <Stack gap={6}>
   <Input.Wrapper label="Slack channel" description="Type part of its name to narrow the list, or paste its id (starts with C or G) or its Slack link." labelProps={{ htmlFor: fieldId }} id={`${fieldId}-wrapper`} styles={{ label: { fontWeight: 600 } }}>
    <Stack gap={4} mt={6}>
     <TextInput type="search" aria-label="Find a channel" value={search} onChange={event => setSearch(event.currentTarget.value)} placeholder="Search channels" autoComplete="off" data-testid="slack-channel-search" />
     <NativeSelect id={fieldId} value={value} onChange={event => { const next = event.currentTarget.value;setChosen(next);setChosenShared(loaded.find(channel => channel.id === next)?.shared === true);setInvite(undefined); }}>
      <option value="" disabled>Pick a channel</option>
      {options.map(option => <option key={option.value} value={option.value} disabled={Boolean(option.disabled)}>{visibleText(option.label)}</option>)}
     </NativeSelect>
    </Stack>
   </Input.Wrapper>
  </Stack>
  {pasted !== undefined && <>
   <Button data-testid="slack-channel-use-id" disabled={pastedTaken} onClick={() => { setChosen(pasted);setChosenShared(pastedKnown?.shared === true);setInvite(undefined); }}>{pastedKnown === undefined ? `Use channel ${pasted}` : `Use ${channelLabel(pasted, pastedKnown.name)}`}</Button>
   {pastedTaken && <p data-testid="slack-channel-taken">That channel is linked to {pastedKnown.linkedProject ?? "another project"}. Unlink it there first.</p>}
  </>}
  {searching && (fetching || (shown.length === 0 && hasMore && !failedMore)) && <p role="status" data-testid="slack-channels-loading">Loading more…</p>}
  {searching && shown.length === 0 && !hasMore && !fetching && <p role="status" data-testid="slack-channels-no-match">No channel named <strong><VisibleText text={search.trim()} /></strong> in the list. A private channel shows once Rovara is invited; or paste the channel's id or Slack link above.</p>}
  {failedMore && <p role="alert" data-testid="slack-channels-more-error">Couldn't load more channels just now.</p>}
  {hasMore && <Button data-testid="slack-channels-more" busy={fetching} onClick={() => { void loadMore(); }}>More channels</Button>}
  <div className="rv-connect-actions">
   {chosenShared
    ? <Button variant="primary" busy={busy} disabled={chosen === undefined || chosen === current} data-testid="slack-shared-confirm" onClick={() => { if (chosen !== undefined) void link(chosen, false, true); }}>Link shared channel</Button>
    : <Button variant="primary" busy={busy} disabled={chosen === undefined || chosen === current} data-testid="slack-channel-link" onClick={() => { if (chosen !== undefined) void link(chosen, false); }}>Link channel</Button>}
   {onCancel !== undefined && <Button onClick={onCancel}>Cancel</Button>}
  </div>
  {chosenShared && chosen !== current && <p role="alert" data-testid="slack-shared-warning"><VisibleText text={SHARED_WARNING} /></p>}
  {slashLink && <p className="rv-connect-note">Or type <code>/rovara link {project}</code> in the channel.</p>}
  {invite !== undefined && <div role="status" data-testid="slack-invite-needed"><p><VisibleText text={invite.message} /></p><Button variant="primary" busy={busy} data-testid="slack-channel-check" onClick={() => { void link(invite.id, true, invite.confirmShared); }}>Check</Button></div>}
  {error !== undefined && <p role="alert" data-testid="slack-channel-error"><VisibleText text={error} /></p>}
 </div>;
}

/** Mantine controls need the provider; the project page has it, and the row mounted alone (the checklist, a test) gets its own. */
export function SlackChannelRow(props: Props) { return <MantineAppearance><SlackChannelRowView {...props} /></MantineAppearance>; }
function SlackChannelRowView({ project, mode, canEdit, skipped = false, onSkip, onUndoSkip }: Props) {
 const api = useIntegrationsApi(), query = useQueryClient(), install = useSlackInstall();
 const linked = useQuery({ queryKey: ["slack", "project-channel", project], queryFn: () => api.projectChannel(project), retry: false });
 const [editing, setEditing] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [note, setNote] = useState<string>();
 const channelId = linked.data?.channels[0]?.id;
 // The channel's name: from the read when Code sends it, else what the link answer gave, else a bounded look through the list; `#<id>` when none is found (Code's link read carries ids only).
 const names = useChannelNames(project, linked.data?.channels.slice(0, 1) ?? [], canEdit), name = channelId === undefined ? undefined : names.name(channelId);
 async function unlink() {
  setBusy(true);setError(undefined);
  try { await api.unlinkChannel(project);setNote("Channel removed. Threads already started keep working.");void query.invalidateQueries({ queryKey: ["slack"] }); }
  catch (e) { setError(e instanceof Error ? e.message : "Slack could not be checked just now; try again."); }
  finally { setBusy(false); }
 }
 const state: SlackRowState = channelId !== undefined ? "done" : skipped ? "skipped" : "optional";
 const heading = <h3>Slack channel {mode === "checklist" && <span className="rv-connect-optional">{state === "done" ? "Done" : state === "skipped" ? "Skipped (optional)" : "Optional"}</span>}</h3>;
 const wrap = (children: ReactNode) => <section className="rv-connect-row" aria-label="Slack channel" data-testid="slack-channel-row" data-state={state}>{heading}{children}</section>;
 if (linked.isPending) return wrap(<p>Checking Slack…</p>);
 if (linked.isError) return wrap(<><p data-testid="slack-channel-read-error"><VisibleText text={readFailure(linked.error, "Couldn't read the Slack channel just now; try again.")} /></p><Button onClick={() => { void linked.refetch(); }}>Try again</Button></>);
 if (mode === "checklist" && skipped && channelId === undefined) return wrap(<><p data-testid="slack-channel-skipped">Skipped. You can link a channel later in Project settings.</p>{onUndoSkip !== undefined && <Button onClick={onUndoSkip}>Link a channel now</Button>}</>);
 if (!linked.data.connected) return wrap(<>
  <p data-testid="slack-channel-not-connected">Add Rovara to Slack first, then pick this project's channel.</p>
  {canEdit && <div className="rv-connect-actions"><Button variant={mode === "checklist" ? "secondary" : "primary"} busy={install.busy} data-testid="slack-row-add" onClick={() => { void install.start(); }}>Add to Slack</Button>{mode === "checklist" && onSkip !== undefined && <Button variant="quiet" data-testid="slack-channel-skip" onClick={onSkip}>Set up later</Button>}</div>}
  {install.error !== undefined && <p role="alert"><VisibleText text={install.error} /></p>}
 </>);
 if (channelId !== undefined && !editing) return wrap(<>
  <p role="status" data-testid="slack-channel-linked">Linked to <strong><VisibleText text={channelLabel(channelId, name)} /></strong>.</p>
  {linked.data.channels[0]?.shared === true && <p data-testid="slack-channel-shared"><VisibleText text={confirmedWords(linked.data.channels[0].confirmedByName, linked.data.channels[0].confirmedAt)} /></p>}
  {canEdit && <div className="rv-connect-actions"><Button data-testid="slack-channel-change" onClick={() => { setEditing(true);setNote(undefined); }}>Change</Button><Button busy={busy} data-testid="slack-channel-remove" onClick={() => { void unlink(); }}>Remove</Button></div>}
  {error !== undefined && <p role="alert" data-testid="slack-channel-error"><VisibleText text={error} /></p>}
 </>);
 if (!canEdit) return wrap(<p>No channel linked yet. A company owner or admin, or this project's admin, can link one.</p>);
 return wrap(<>
  {note !== undefined && <p role="status" data-testid="slack-channel-note"><VisibleText text={note} /></p>}
  <p>Pick the channel where this project's work is discussed. Public channels are joined for you; for a private channel, invite Rovara first.</p>
  <ChannelPicker project={project} {...(channelId === undefined ? {} : { current: channelId })} onDone={() => { setEditing(false);setNote(undefined); }} {...(editing ? { onCancel: () => setEditing(false) } : {})} />
  {mode === "checklist" && onSkip !== undefined && channelId === undefined && <Button data-testid="slack-channel-skip" onClick={onSkip}>Set up later</Button>}
 </>);
}
