/**
 * "Request access" on the create-company page. Rovara has no request form or server route for it yet, so it is a plain mail link: the person's mail program opens with the
 * request already written. NOTE FOR THE OWNER: this address is a placeholder to be confirmed (or replaced by a form address) before it reaches production.
 */
export const REQUEST_ACCESS_EMAIL = "access@rovara.dev";
export const REQUEST_ACCESS_HREF = `mailto:${REQUEST_ACCESS_EMAIL}?subject=${encodeURIComponent("Rovara access request")}&body=${encodeURIComponent("Hi, I'd like to try Rovara. Please send me an access code.\n\nMy name and company:\n")}`;
