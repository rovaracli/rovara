import { useAppHost } from "./host.js";

/**
 * Where this page runs, from the host: the label of a non-production environment ("Beta"; none on production), whether the `/rovara link` Slack command is installed here, whether the
 * public signup switch is on (`publicEntry`: only then do the public-entry additions show; off, every screen is as it was) and whether the public pages have a private support address
 * (`publicHelp`: only then does a help link to them show).
 */
export function useEnvironment(): { label: string | undefined; slackLinkCommand: boolean; publicEntry: boolean; publicHelp: boolean } {
 const read = useAppHost().environment?.();
 const publicEntry = read?.publicEntry === true;
 return { label: read?.label, slackLinkCommand: read?.slackLinkCommand === true, publicEntry, publicHelp: publicEntry && read?.publicHelp === true };
}
