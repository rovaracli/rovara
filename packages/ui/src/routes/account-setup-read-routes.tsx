import { Navigate, type RouteObject } from "react-router";
/**
 * G5 ship: the account pages own the real /app/account addresses, each a lazy route (one chunk, LazyPages). Relative to the /app parent.
 * The setup frames (company progress, workflows for setup, setup run progress and journal) are mounted by the lazy /app/onboard route (OnboardPage), around the live wizard.
 */
export function accountSetupReadRoutes(): RouteObject[] {
 return [
  { path: "account", lazy: async () => ({ Component: (await import("../screens/account-setup-read/LazyPages.js")).AccountPage }) },
  { path: "account/github", lazy: async () => ({ Component: (await import("../screens/account-setup-read/LazyPages.js")).GithubAccountPage }) },
  // The Slack link confirm page (a Slack DM's link) and the People confirm page (a proposed role or ownership change). The token is read once and removed from the address, so the route keeps matching without it.
  { path: "account/slack/link/:token?", lazy: async () => ({ Component: (await import("../screens/account-setup-read/LazyPages.js")).SlackLinkPage }) },
  { path: "people/confirm/:token?", lazy: async () => ({ Component: (await import("../screens/account-setup-read/LazyPages.js")).PeopleConfirmEntry }) },
  // API keys stay out of the product until the full keys lane ships (KEYS-0): the old address lands on Account.
  { path: "account/automation-keys", element: <Navigate to="/app/account" replace /> },
 ];
}
