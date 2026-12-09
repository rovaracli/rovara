import { assetOrigin } from "./headers.js";
/** The file name of the app's main script in the built `index.html`: this build's identity (its name carries a hash of its content). */
export function mainBundleOf(index: string): string | undefined {
 return /<script\b[^>]*\bsrc=["']\.\/assets\/([A-Za-z0-9._-]+\.js)["'][^>]*\btype=["']module["'][^>]*>/i.exec(index)?.[1]
  ?? /<script\b[^>]*\btype=["']module["'][^>]*\bsrc=["']\.\/assets\/([A-Za-z0-9._-]+\.js)["'][^>]*>/i.exec(index)?.[1];
}
/** The page's environment: a label for a non-production environment ("Beta"), and whether the `/rovara link` Slack command is installed there. Both are plain words; anything else is dropped. */
export interface ShellEnvironment { label?: string; slackLinkCommand?: boolean }
export const ENVIRONMENT_LABEL = /^[A-Za-z][A-Za-z0-9 -]{0,23}$/u;
export function renderShell(index: string, origin: string, nonce: string, environment: ShellEnvironment = {}): string {
 if (!/^[A-Za-z0-9_-]+$/.test(nonce)) throw new Error("Invalid response nonce.");
 const main = mainBundleOf(index);
 const extra = (environment.label !== undefined && ENVIRONMENT_LABEL.test(environment.label) ? `<meta name="rovara-environment" content="${environment.label}">` : "") + (environment.slackLinkCommand === true ? '<meta name="rovara-slack-link-command" content="on">' : "");
 return index.replaceAll("./assets/", `${assetOrigin(origin)}/app/assets/`).replace(/<head(?:\s[^>]*)?>/i, head => `${head}<meta name="csp-nonce" content="${nonce}">${main === undefined ? "" : `<meta name="rovara-cloud-app" content="${main}">`}${extra}`);
}
