/**
 * "Request access" on the create-company page opens the Rovara access-request Google Form in a new tab (owner decision 2026-12-09: a Google Form, not an in-app form).
 * This is the one place the default address lives. A deployment can point it elsewhere with CLOUD_REQUEST_ACCESS_URL (the page server hands it to the page as `host.environment().requestAccessUrl`).
 */
export const REQUEST_ACCESS_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSc2anHyYHbmvf15wIo6lC0KGByPszDpWSXJwjiEAf6IppWIAA/viewform";
/** A request-access address is an https link with no spaces, quotes, angle brackets, ampersands or backslashes; anything else is dropped and the default is used. */
export const REQUEST_ACCESS_URL_PATTERN = /^https:\/\/[^\s"'<>&\\]{1,1000}$/u;
export function requestAccessHref(configured: string | undefined): string {
  return configured !== undefined && REQUEST_ACCESS_URL_PATTERN.test(configured) ? configured : REQUEST_ACCESS_FORM_URL;
}
