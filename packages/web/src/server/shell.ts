import { assetOrigin } from "./headers.js";
/** The file name of the app's main script in the built `index.html`: this build's identity (its name carries a hash of its content). */
export function mainBundleOf(index: string): string | undefined {
 return /<script\b[^>]*\bsrc=["']\.\/assets\/([A-Za-z0-9._-]+\.js)["'][^>]*\btype=["']module["'][^>]*>/i.exec(index)?.[1]
  ?? /<script\b[^>]*\btype=["']module["'][^>]*\bsrc=["']\.\/assets\/([A-Za-z0-9._-]+\.js)["'][^>]*>/i.exec(index)?.[1];
}
/** The page's environment: a label for a non-production environment ("Beta"), whether the `/rovara link` Slack command is installed there, and an own address for the "Request access" form. The first two are plain words and the address is an https link; anything else is dropped. */
export interface ShellEnvironment { label?: string; slackLinkCommand?: boolean; requestAccessUrl?: string; /** The public signup switch is on: the app may draw the public-entry additions. Absent: the app is exactly as before. */ publicEntry?: boolean; /** The public pages have a private support address, so the app may link to their help section. */ publicHelp?: boolean }
/** An https link with no spaces, quotes, angle brackets, ampersands or backslashes, so it can sit in a meta attribute as it is. */
export const REQUEST_ACCESS_URL = /^https:\/\/[^\s"'<>&\\]{1,1000}$/u;
export const ENVIRONMENT_LABEL = /^[A-Za-z][A-Za-z0-9 -]{0,23}$/u;
export function renderShell(index: string, origin: string, nonce: string, environment: ShellEnvironment = {}): string {
 if (!/^[A-Za-z0-9_-]+$/.test(nonce)) throw new Error("Invalid response nonce.");
 const main = mainBundleOf(index);
 const formUrl = environment.requestAccessUrl !== undefined && REQUEST_ACCESS_URL.test(environment.requestAccessUrl) ? `<meta name="rovara-request-access-url" content="${environment.requestAccessUrl}">` : "";
 const extra = formUrl + (environment.label !== undefined && ENVIRONMENT_LABEL.test(environment.label) ? `<meta name="rovara-environment" content="${environment.label}">` : "") + (environment.slackLinkCommand === true ? '<meta name="rovara-slack-link-command" content="on">' : "")
  + (environment.publicEntry === true ? '<meta name="rovara-public-entry" content="on">' + (environment.publicHelp === true ? '<meta name="rovara-public-help" content="on">' : "") : "");
 const labelled = environment.label !== undefined && ENVIRONMENT_LABEL.test(environment.label);
 // The tab says where it is (AUTH-P1): "Rovara (Beta)" in a labelled environment, plain "Rovara" in production. The label matched ENVIRONMENT_LABEL, so it holds nothing that needs escaping.
 const titled = labelled ? index.replace(/<title>Rovara<\/title>/u, `<title>Rovara (${environment.label!})</title>`) : index;
 return titled.replaceAll("./assets/", `${assetOrigin(origin)}/app/assets/`).replace(/<head(?:\s[^>]*)?>/i, head => `${head}<meta name="csp-nonce" content="${nonce}">${main === undefined ? "" : `<meta name="rovara-cloud-app" content="${main}">`}${extra}`);
}
