import { useQuery } from "@tanstack/react-query";
import { useOnboardingApi } from "../../../api/onboarding.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { isGithubUrl } from "../../../text/links.js";

/** GitHub's own settings page for one installation of the app (where its repositories are chosen): a personal account's, or an organization's. */
export function installationSettingsUrl(installation: { installationId: number; accountLogin: string; accountType?: string | undefined }): string | undefined {
 if (!Number.isSafeInteger(installation.installationId) || installation.installationId <= 0 || !/^[A-Za-z0-9-]{1,39}$/u.test(installation.accountLogin)) return undefined;
 const url = installation.accountType === "Organization" ? `https://github.com/organizations/${installation.accountLogin}/settings/installations/${String(installation.installationId)}` : `https://github.com/settings/installations/${String(installation.installationId)}`;
 return isGithubUrl(url) ? url : undefined;
}

/** Why a repository may be missing from the picker (Batch 1205G, gap 14): Rovara sees only the repositories the GitHub App is installed on, and where to change that. */
export function MissingRepoNote() {
 const api = useOnboardingApi(), installs = useQuery({ queryKey: ["github", "installations"], queryFn: api.installations, retry: false });
 const links = (installs.data?.installations ?? []).filter(item => item.status === "active").flatMap(item => { const url = installationSettingsUrl(item); return url === undefined ? [] : [{ url, login: item.accountLogin }]; });
 return <p style={{ color: "var(--rv-text-muted)", fontSize: "0.875rem", margin: "0.5rem 0" }} data-testid="missing-repo-note">Don't see a repo? Rovara can only see repos the GitHub App is installed on.{" "}
  {links.length === 0 ? "Change which repos in the app's settings on GitHub." : links.length === 1 ? <>Change which repos: <a href={links[0]!.url} target="_blank" rel="noreferrer noopener" data-testid="missing-repo-link">open the app's settings on GitHub</a>.</>
   : <>Change which repos: {links.map((link, index) => <span key={link.url}>{index > 0 && ", "}<a href={link.url} target="_blank" rel="noreferrer noopener" data-testid="missing-repo-link"><VisibleText text={link.login} /></a></span>)}.</>}
 </p>;
}
