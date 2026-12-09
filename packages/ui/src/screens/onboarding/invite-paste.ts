import { INVITE_LINK_TOKEN } from "@agentx/contracts/web";

/**
 * What the Start page's "paste your invite" box accepts: the invite link itself (`<this site>/app/join#invite=<token>`, any address that ends in `/join` and carries the token in its
 * fragment) or the bare token. Anything else is not an invite, and nothing is sent anywhere for it. The token is a bearer secret: it is only ever handed to the host, which puts it in the
 * join page's fragment, never in a request address or a log.
 */
export function inviteTokenOf(pasted: string): string | undefined {
  const text = pasted.trim();
  if (INVITE_LINK_TOKEN.test(text)) return text;
  try {
    const url = new URL(text);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username !== "" || url.password !== "" || !url.pathname.endsWith("/join") || url.search !== "") return undefined;
    const token = /^#invite=(.*)$/su.exec(url.hash)?.[1];
    return token !== undefined && INVITE_LINK_TOKEN.test(token) ? token : undefined;
  } catch { return undefined; }
}
