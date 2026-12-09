import { useAppHost } from "./host.js";

/** Where this page runs, from the host: the label of a non-production environment ("Beta"; none on production) and whether the `/rovara link` Slack command is installed here. */
export function useEnvironment(): { label: string | undefined; slackLinkCommand: boolean } {
 const read = useAppHost().environment?.();
 return { label: read?.label, slackLinkCommand: read?.slackLinkCommand === true };
}
