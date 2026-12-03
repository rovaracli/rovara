import { useQuery } from "@tanstack/react-query";
import { useIntegrationsApi } from "../../api/integrations.js";
import { VisibleText } from "../../design/VisibleText.js";
import { channelLabel, useChannelNames } from "../connect/channel-names.js";

/**
 * The project's linked Slack channel(s) in the header facts, read from the route the Slack settings already use (`GET /v1/app/projects/{p}/slack/channel`, which serves ids only, or a name too once Code sends it). Each shows as `#name`: the name the read carries, else (for a person who may edit the project) a bounded look through the channel list, as the Slack settings row does. When no name comes back it shows `#<id>`, never a vague fallback line. While that look-up is still running nothing is drawn for the channel, so the id does not flash before the name. Nothing is drawn while the read is pending, fails, is refused (Code serves that route to admins only) or says no channel is linked: a header never claims a channel it could not read (DEC 540).
 */
export function ProjectChannels({ project, canEdit }: { project: string; canEdit: boolean }) {
 const api = useIntegrationsApi();
 const linked = useQuery({ queryKey: ["slack", "project-channel", project], queryFn: () => api.projectChannel(project), retry: false });
 const channels = linked.data?.connected === true ? linked.data.channels : [];
 const names = useChannelNames(project, channels, canEdit);
 if (channels.length === 0) return null;
 return <>{channels.map(({ id }) => {
  const name = names.name(id);
  return <span key={id} data-testid="project-slack-channel" title="Linked Slack channel">{name !== undefined || names.settled ? <VisibleText text={channelLabel(id, name)} /> : null}</span>;
 })}</>;
}
