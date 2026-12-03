// A linked Slack channel's name. Code's link read carries ids only (a name too, once Code sends it), so the name comes from, in order: the read itself, the name
// the link answer just gave (kept here), then a bounded look through the channel list. Nothing is ever blank: the fallback is `#<id>`.
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useIntegrationsApi } from "../../api/integrations.js";

/** How many list pages a name look-up reads at most (each is one Slack page, filtered by Code, so a page may carry only a few channels). */
export const NAME_LOOKUP_PAGES = 5;
const key = (project: string, ids: readonly string[]) => ["slack", "channel-names", project, ids.join(",")] as const;

/** Keeps the name a link answer (or the picker) just gave, for the one-channel read that follows it. */
export function rememberChannelName(query: QueryClient, project: string, id: string, name: string): void {
 if (name !== "") query.setQueryData(key(project, [id]), { [id]: name });
}

/** `#name`, or `#<id>` when the name is not known (never empty). */
export function channelLabel(id: string, name: string | undefined): string { return `#${name === undefined || name === "" ? id : name}`; }

/** The names of `channels` (project's linked ones). `lookUp` says whether the channel list may be read (Code serves it to people who may edit the project). `settled`: every name is known, or the look-up is over (found or not, or not allowed). */
export function useChannelNames(project: string, channels: readonly { id: string; name?: string | undefined }[], lookUp: boolean): { name: (id: string) => string | undefined; settled: boolean } {
 const api = useIntegrationsApi(), ids = channels.map(channel => channel.id), given = new Map(channels.flatMap(channel => channel.name === undefined || channel.name === "" ? [] : [[channel.id, channel.name] as const]));
 const missing = ids.filter(id => !given.has(id));
 const found = useQuery({
  queryKey: key(project, missing), enabled: lookUp && missing.length > 0, retry: false, staleTime: 300000, refetchOnWindowFocus: false,
  queryFn: async (): Promise<Record<string, string>> => {
   const names: Record<string, string> = {};
   let cursor: string | undefined;
   for (let read = 0; read < NAME_LOOKUP_PAGES; read++) {
    const page = await api.slackChannels(project, cursor);
    for (const channel of page.channels) if (missing.includes(channel.id) && channel.name !== "") names[channel.id] = channel.name;
    if (missing.every(id => names[id] !== undefined) || page.nextCursor === undefined) break;
    cursor = page.nextCursor;
   }
   return names;
  },
 });
 return { name: id => given.get(id) ?? found.data?.[id], settled: missing.length === 0 || !lookUp || found.isSuccess || found.isError };
}
