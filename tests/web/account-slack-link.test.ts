// @vitest-environment jsdom
// "Your Slack account" on Account, the confirm page a Slack DM's link opens, "People linked" on the Connections page's Slack card, and the People confirm page, all in the app.
// Every row state, every confirm-page state (the preview with each email hint, each of Code's eight refusals, a link that ran out, a failed read, the confirm and its refusals), the token leaving the
// address, and what each person may do (a member sees no list and Rovara asks nothing; an admin lists and removes; nobody links someone else).
import { describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { SLACK_DECLINED_NOTICE, SLACK_LINK_ERROR_CODES, expiresIn, readMySlackLinks, readPendingSlackLink, readSlackLinked, readSlackDeclinedState, readSlackLinkedState, readSlackPeople, readSlackUnlinked, slackLinkedNotice } from "../../packages/ui/src/api/slack-person-link.js";
import { readPeopleConfirm, readPeopleConfirmed } from "../../packages/ui/src/api/people-confirm.js";
import { CompanyConnections } from "../../packages/ui/src/screens/connect/CompanyConnections.js";
import { SLACK_LINK_WORDS } from "../../packages/cloud-server/src/index.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const SIGN_INS = { signIns: [{ method: "github", primary: true }], linkable: ["slack", "github"] };
const AT = "2026-12-01T10:00:00Z";
const TOKEN = "T".repeat(32);
const TEAM = "TACME0001";
const LINK = "lnk_0123456789abcdef";
const IN_TEN = () => new Date(Date.now() + 10 * 60_000 - 5_000).toISOString();
const NONE = { links: [] };
const LINKED = { links: [{ linkId: LINK, teamId: TEAM, workspaceName: "Acme Workspace", slackUserMasked: "U0N…XYZ", slackDisplayName: "Nova R", linkedAt: AT }] };
const pending = (extra: Record<string, unknown> = {}) => ({ workspaceName: "Acme Workspace", slackDisplayName: "Nova R", slackUserMasked: "U0N…XYZ", companyName: "Acme", expiresAt: IN_TEN(), emailMatch: "match", ...extra });
const refusal = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const CONNECT = "Connect Slack user Nova R to your Rovara account in Acme";
const PENDING_PATH = `/v1/app/me/slack-links/pending/${TOKEN}`;

function mount(path: string, respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>, role: "owner" | "admin" | "member" = "member") {
 const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: role }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
 const f = fakeHost(async r => (r.path === "/v1/app/nav" ? ok(nav) : r.path === "/v1/app/me" ? ok(identity) : r.path === "/v1/app/me/sign-ins" ? ok(SIGN_INS) : r.path === "/v1/app/me/github" ? ok({ linked: false }) : r.path === "/v1/app/me/linear" ? ok({ connected: false, linked: false }) : respond(r)));
 const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, ...view, router, query, close: () => { view.unmount(); router.dispose(); query.clear(); cleanup(); } };
}
const writes = (f: ReturnType<typeof mount>) => f.request.mock.calls.map(([r]) => r).filter(r => r.method !== "GET");
/** The Slack row once its read has answered (the loading line and the answer are different list items). */
const row = async () => { await screen.findByRole("listitem", { name: "Your Slack account" }); await waitFor(() => expect(screen.queryByText(/Checking your Slack link/)).toBeNull()); return within(screen.getByRole("listitem", { name: "Your Slack account" })); };
const words = async (state: string) => { const box = await screen.findByTestId("slack-confirm-refused"); expect(box.getAttribute("data-state")).toBe(state); return screen.getByTestId("slack-confirm-words").textContent; };

describe("the readers", () => {
 it("read only the shapes Cloud answers, as plain text", () => {
  expect(readMySlackLinks({ links: [{ ...LINKED.links[0], extra: 1 }] })).toEqual(LINKED);
  expect(readMySlackLinks({ links: [{ linkId: LINK, teamId: TEAM, workspaceName: "W", slackUserMasked: "U1", linkedAt: AT }] })).toEqual({ links: [{ linkId: LINK, teamId: TEAM, workspaceName: "W", slackUserMasked: "U1", linkedAt: AT }] });
  for (const bad of [{}, { links: "x" }, { links: [{ linkId: LINK, teamId: "x", workspaceName: "W", slackUserMasked: "U1", linkedAt: AT }] }, { links: [{ teamId: TEAM, workspaceName: "W", slackUserMasked: "U1", linkedAt: AT }] }, { links: [{ linkId: "a/b", teamId: TEAM, workspaceName: "W", slackUserMasked: "U1", linkedAt: AT }] }, { links: [{ linkId: LINK, teamId: TEAM, workspaceName: "a‮b", slackUserMasked: "U1", linkedAt: AT }] }, { links: [{ linkId: LINK, teamId: TEAM, workspaceName: "W", slackUserMasked: "U1", linkedAt: "soon" }] }, null]) expect(() => readMySlackLinks(bad)).toThrow();
  expect(readPendingSlackLink({ ...pending(), emailMatch: "maybe", secret: 1 }).emailMatch).toBe("unknown");
  expect(() => readPendingSlackLink({ ...pending(), companyName: undefined })).toThrow();
  expect(readSlackLinked({ linked: true, workspaceName: "W" })).toEqual({ workspaceName: "W" });
  expect(() => readSlackLinked({ linked: false, workspaceName: "W" })).toThrow();
  expect(readSlackPeople({ people: [{ personId: me, name: "Maya", slackUserMasked: "U1", linkedAt: AT, extra: 1 }] })).toEqual({ people: [{ personId: me, name: "Maya", slackUserMasked: "U1", linkedAt: AT }] });
  expect(() => readSlackPeople({ people: [{ personId: "short", slackUserMasked: "U1", linkedAt: AT }] })).toThrow();
  expect(readSlackUnlinked({ unlinked: true })).toEqual({ unlinked: true });
  expect(() => readSlackUnlinked({})).toThrow();
  expect(readPeopleConfirm({ status: "pending", effect: "Change Maya to Viewer.", expiresAt: AT })).toEqual({ status: "pending", effect: "Change Maya to Viewer.", expiresAt: AT });
  expect(readPeopleConfirm({ status: "complete" })).toEqual({ status: "complete" });
  for (const bad of [{ status: "pending", effect: "", expiresAt: AT }, { status: "pending", effect: "x", expiresAt: "soon" }, { status: "other" }, null]) expect(() => readPeopleConfirm(bad)).toThrow();
  expect(readPeopleConfirmed({ status: "COMMITTED" })).toEqual({ status: "COMMITTED" });
  expect(() => readPeopleConfirmed({ status: "done" })).toThrow();
 });
 it("reads the notice's state strictly and says the sentence the owner asked for", () => {
  expect(readSlackLinkedState({ slackLinked: { name: "Nova R", workspace: "Acme Workspace" } })).toEqual({ name: "Nova R", workspace: "Acme Workspace" });
  for (const bad of [null, {}, { slackLinked: "x" }, { slackLinked: { name: "", workspace: "W" } }, { slackLinked: { name: "a‮b", workspace: "W" } }]) expect(readSlackLinkedState(bad)).toBeUndefined();
  expect(slackLinkedNotice({ name: "Nova R", workspace: "Acme Workspace" })).toBe("Slack user Nova R in Acme Workspace is now linked to your Rovara account. Go back to Slack and send your message again.");
 });
 it("reads the declined state strictly", () => {
  expect(readSlackDeclinedState({ slackDeclined: true })).toBe(true);
  for (const bad of [null, {}, { slackDeclined: "yes" }, { slackDeclined: false }]) expect(readSlackDeclinedState(bad)).toBe(false);
 });
 it("says how long the link has left", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  expect(expiresIn(new Date(now + 9 * 60_000 + 1_000).toISOString(), now)).toBe("expires in 10 minutes");
  expect(expiresIn(new Date(now + 2 * 60_000).toISOString(), now)).toBe("expires in 2 minutes");
  expect(expiresIn(new Date(now + 20_000).toISOString(), now)).toBe("expires in less than a minute");
  expect(expiresIn(new Date(now - 1).toISOString(), now)).toBeUndefined();
  expect(expiresIn("soon", now)).toBeUndefined();
 });
});

describe("Account: how you sign in, and your accounts in other tools", () => {
 it("groups the section in two, keeps Connect Slack under sign-ins and explains the difference in one plain line", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/slack-links" ? ok(NONE) : ok({})));
  try {
   const signIn = (await screen.findByRole("heading", { name: "How you sign in" })).closest("section")!;
   const tools = screen.getByRole("heading", { name: "Your accounts in other tools" }).closest("section")!;
   expect(screen.queryByRole("heading", { name: "Signing in and identities" })).toBeNull();
   expect(await within(signIn).findByRole("button", { name: "Connect Slack" })).toBeTruthy();
   expect(within(signIn).getByText("Connect Slack lets you sign in with Slack. It is also your one Slack link: it links that Slack account to you in your company's workspace, so Rovara knows your Slack messages are you. You can see and unlink it under Your Slack account below.")).toBeTruthy();
   expect(within(tools).getByRole("listitem", { name: "Your Slack account" })).toBeTruthy();
   expect(within(tools).getByRole("listitem", { name: "Your GitHub account" })).toBeTruthy();
   expect(within(tools).getByRole("listitem", { name: "Your Linear account" })).toBeTruthy();
   expect(within(signIn).queryByRole("listitem", { name: "Your Slack account" })).toBeNull();
  } finally { f.close(); }
 });
});

describe("Account: the Slack row", () => {
 it("not linked: says how to link from Slack, offers no Connect button and writes nothing", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/slack-links" ? ok(NONE) : ok({})));
  try {
   const r = await row();
   expect(await r.findByText(/Not linked\. Use Connect Slack under How you sign in: it signs you in with Slack and links it to you\. Or message Rovara in Slack and tap the link it sends you\. Either way it is the same one link\./)).toBeTruthy();
   expect(r.queryByRole("button")).toBeNull();
   expect(writes(f)).toHaveLength(0);
   await expectNoAxeViolations(document.body);
  } finally { f.close(); }
 });
 it("linked: shows the Slack name, the masked id, the workspace and the date as plain text, with Unlink", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/slack-links" ? ok({ links: [{ ...LINKED.links[0], slackDisplayName: "<b>Nova</b>" }] }) : ok({})));
  try {
   const r = await row();
   expect((await r.findByTestId("slack-display")).textContent).toBe("<b>Nova</b>");
   expect(r.getByText(/^Linked as/).textContent).toContain("(U0N…XYZ) in Acme Workspace since");
   expect(r.getByText("Linked")).toBeTruthy();
   expect(r.getByRole("button", { name: "Unlink your Slack account in Acme Workspace" })).toBeTruthy();
   expect(r.queryByText(/Message Rovara in Slack/)).toBeNull();
   await expectNoAxeViolations(document.body);
  } finally { f.close(); }
 });
 it("linked with no Slack name: shows the masked id as the name", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/slack-links" ? ok({ links: [{ linkId: LINK, teamId: TEAM, workspaceName: "Acme Workspace", slackUserMasked: "U0N…XYZ", linkedAt: AT }] }) : ok({})));
  try { expect((await (await row()).findByTestId("slack-display")).textContent).toBe("U0N…XYZ"); } finally { f.close(); }
 });
 it("Unlink asks first in the owner's words, then deletes that account only, says so and reads the row again", async () => {
  let linked = true;
  const f = mount("/app/account", r => (r.method === "DELETE" ? (linked = false, ok({ unlinked: true })) : r.path === "/v1/app/me/slack-links" ? ok(linked ? LINKED : NONE) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Unlink your Slack account in Acme Workspace" }));
   const dialog = await screen.findByRole("dialog", { name: "Unlink this Slack account?" });
   expect(within(dialog).getByText("Rovara will stop running Slack messages from it as you. You can link it again any time.")).toBeTruthy();
   expect(writes(f)).toHaveLength(0);
   fireEvent.click(within(dialog).getByRole("button", { name: "Unlink Slack account" }));
   await waitFor(() => expect(writes(f)).toEqual([expect.objectContaining({ method: "DELETE", path: `/v1/app/me/slack-links/${TEAM}/${LINK}` })]));
   expect((await screen.findByTestId("slack-link-notice")).textContent).toBe("Your Slack account is unlinked.");
   expect(await screen.findByText(/Not linked\. Use Connect Slack under How you sign in/)).toBeTruthy();
  } finally { f.close(); }
 });
 it("Keep it linked closes the dialog and sends nothing", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/slack-links" ? ok(LINKED) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Unlink your Slack account in Acme Workspace" }));
   fireEvent.click(within(await screen.findByRole("dialog", { name: "Unlink this Slack account?" })).getByRole("button", { name: "Keep it linked" }));
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("a refused Unlink says so in the dialog, in Cloud's words, and keeps the link", async () => {
  const f = mount("/app/account", r => (r.method === "DELETE" ? refusal(503, "RUNTIME_UNAVAILABLE", SLACK_LINK_WORDS.unlinkUnavailable) : r.path === "/v1/app/me/slack-links" ? ok(LINKED) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Unlink your Slack account in Acme Workspace" }));
   const dialog = await screen.findByRole("dialog", { name: "Unlink this Slack account?" });
   fireEvent.click(within(dialog).getByRole("button", { name: "Unlink Slack account" }));
   expect((await within(dialog).findByRole("alert")).textContent).toBe(SLACK_LINK_WORDS.unlinkUnavailable);
   expect(screen.queryByTestId("slack-link-notice")).toBeNull();
  } finally { f.close(); }
 });
 it("while Code serves no such route it says it can't tell yet, and offers nothing", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/slack-links" ? refusal(501, "NOT_ON_CODE_YET", "x") : ok({})));
  try {
   const r = await row();
   await waitFor(() => expect(r.getByText(/Can't tell yet/)).toBeTruthy());
   expect(r.queryByRole("button", { name: /Unlink/ })).toBeNull();
  } finally { f.close(); }
 });
});

describe("the confirm page", () => {
 const open = (respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse> = () => ok({}), path = `/app/account/slack/link/${TOKEN}`) =>
  mount(path, r => (r.path === PENDING_PATH && r.method === "GET" ? ok(pending()) : respond(r)));

 it("reads the token once and removes it from the address, whatever happens next", async () => {
  const f = open();
  try {
   await screen.findByTestId("slack-confirm-ready");
   expect(f.router.state.location.pathname).toBe("/app/account/slack/link");
   expect(f.router.state.location.pathname + f.router.state.location.search + f.router.state.location.hash).not.toContain(TOKEN);
   expect(f.request.mock.calls.filter(([r]) => r.path === PENDING_PATH)).toHaveLength(1);
  } finally { f.close(); }
 });
 it("shows who would be linked to whom, the expiry, the warning and both buttons, and links nothing yet", async () => {
  const f = open();
  try {
   const body = await screen.findByTestId("slack-confirm-body");
   expect(screen.getByRole("heading", { name: "Link this Slack account to you?" })).toBeTruthy();
   expect(body.textContent).toBe("Slack user Nova R (U0N…XYZ) in Acme Workspace will be linked to Priya in Acme. After that, Rovara runs what that Slack user asks as you, in the projects you can use.");
   expect(screen.getByTestId("slack-confirm-expires").textContent).toBe("This link expires in 10 minutes.");
   expect(screen.getByTestId("slack-confirm-warning").getAttribute("data-tone")).toBe("caution");
   expect(screen.getByTestId("slack-confirm-warning").getAttribute("role")).toBe("note");
   expect(screen.getByTestId("slack-confirm-warning").textContent).toBe("Only confirm if you just messaged Rovara from that Slack account and it sent you this link. If someone sent you this link, close this page.");
   expect(screen.getByRole("button", { name: CONNECT })).toBeTruthy();
   expect(screen.getByRole("button", { name: "Not me" })).toBeTruthy();
   expect(document.body.textContent).not.toContain("Environment");
   expect(writes(f)).toHaveLength(0);
   await expectNoAxeViolations(document.body);
  } finally { f.close(); }
 });
 it.each([["match", "Their Slack email matches yours."], ["different", "Their Slack email is different from yours."]] as const)("says the email hint line when it is %s", async (emailMatch, line) => {
  const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? ok(pending({ emailMatch })) : ok({})));
  try { expect((await screen.findByTestId("slack-confirm-email")).textContent).toBe(line); } finally { f.close(); }
 });
 it("says nothing about email when it is unknown or missing", async () => {
  for (const extra of [{ emailMatch: "unknown" }, { emailMatch: undefined }]) {
   const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? ok(pending(extra)) : ok({})));
   try { await screen.findByTestId("slack-confirm-ready"); expect(screen.queryByTestId("slack-confirm-email")).toBeNull(); } finally { f.close(); }
  }
 });
 it("with no Slack name, shows the masked id alone, as plain text", async () => {
  const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? ok(pending({ slackDisplayName: undefined, companyName: "<i>Acme</i>" })) : ok({})));
  try { expect((await screen.findByTestId("slack-confirm-body")).textContent).toContain("Slack user (U0N…XYZ) in Acme Workspace will be linked to Priya in <i>Acme</i>."); } finally { f.close(); }
 });
 it("the confirm button posts an empty body once, goes to Account and says what was linked", async () => {
  const f = open(r => (r.method === "POST" && r.path === `${PENDING_PATH}/confirm` ? ok({ linked: true, workspaceName: "Acme Workspace", slackDisplayName: "Nova R" }) : r.path === "/v1/app/me/slack-links" ? ok(LINKED) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: CONNECT }));
   await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/account"));
   expect(writes(f)).toEqual([expect.objectContaining({ method: "POST", path: `${PENDING_PATH}/confirm`, body: {} })]);
   expect((await screen.findByTestId("slack-link-notice")).textContent).toBe("Slack user Nova R in Acme Workspace is now linked to your Rovara account. Go back to Slack and send your message again.");
   expect(f.router.state.location.search).toBe("");
   await waitFor(() => expect(f.router.state.location.state).toBeNull());
  } finally { f.close(); }
 });
 it("Not me sends nothing, goes to Account and says nothing was linked", async () => {
  const f = open(r => (r.path === "/v1/app/me/slack-links" ? ok(NONE) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Not me" }));
   await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/account"));
   expect(writes(f)).toHaveLength(0);
   expect((await screen.findByTestId("slack-link-notice")).textContent).toBe(SLACK_DECLINED_NOTICE);
   expect(SLACK_DECLINED_NOTICE).toMatch(/^Nothing was linked\./u);
   await waitFor(() => expect(f.router.state.location.state).toBeNull());
  } finally { f.close(); }
 });
 it("a reload after the token was removed says the link has run out, and asks Code nothing", async () => {
  const f = mount("/app/account/slack/link", () => ok({}));
  try {
   expect(await words("EXPIRED_OR_USED")).toBe(SLACK_LINK_WORDS.expiredOrUsed);
   expect(SLACK_LINK_WORDS.expiredOrUsed).toContain("send any message to Rovara in Slack");
   expect(document.body.textContent).not.toContain("Environment");
   expect(f.request.mock.calls.some(([r]) => r.path.includes("slack-links"))).toBe(false);
  } finally { f.close(); }
 });
 it("a link whose time is up says it has expired", async () => {
  const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? ok(pending({ expiresAt: new Date(Date.now() - 1000).toISOString() })) : ok({})));
  try { expect(await words("EXPIRED_OR_USED")).toBe(SLACK_LINK_WORDS.expiredOrUsed); expect(screen.queryByRole("button", { name: CONNECT })).toBeNull(); } finally { f.close(); }
 });
 const SENTENCES: Record<string, string> = {
  EXPIRED_OR_USED: SLACK_LINK_WORDS.expiredOrUsed, WRONG_COMPANY: SLACK_LINK_WORDS.wrongCompany("Other Co", "Acme"), NO_COMPANY: SLACK_LINK_WORDS.noCompany, LINKED_TO_OTHER: SLACK_LINK_WORDS.linkedToOther,
  ALREADY_YOURS: SLACK_LINK_WORDS.alreadyYours, ALREADY_HAVE_OTHER: SLACK_LINK_WORDS.alreadyHaveOther("Old name"), WORKSPACE_REMOVED: SLACK_LINK_WORDS.workspaceRemoved, NOT_SET_UP: SLACK_LINK_WORDS.notSetUp,
 };
 it.each(SLACK_LINK_ERROR_CODES)("the preview's %s refusal says its one sentence, offers no link button and a way back", async code => {
  const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? refusal(409, code, SENTENCES[code]!) : ok({})));
  try {
   expect(await words(code)).toBe(SENTENCES[code]);
   expect(screen.queryByRole("button", { name: CONNECT })).toBeNull();
   fireEvent.click(screen.getByRole("button", { name: "Go to Account" }));
   await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/account"));
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("'already linked to you' is not drawn as a failure", async () => {
  const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? refusal(409, "ALREADY_YOURS", SENTENCES.ALREADY_YOURS!) : ok({})));
  try { await screen.findByTestId("slack-confirm-refused"); expect(screen.getByTestId("slack-confirm-words").getAttribute("data-tone")).toBe("ok"); } finally { f.close(); }
 });
 it("the confirm's own refusal (linked to someone else after the preview) replaces the page with its sentence", async () => {
  const f = open(r => (r.method === "POST" ? refusal(409, "LINKED_TO_OTHER", SENTENCES.LINKED_TO_OTHER!) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: CONNECT }));
   expect(await words("LINKED_TO_OTHER")).toBe(SENTENCES.LINKED_TO_OTHER);
   expect(f.router.state.location.pathname).toBe("/app/account/slack/link");
  } finally { f.close(); }
 });
 it("a temporary failure at the confirm says nothing changed, keeps the buttons and lets the person try again", async () => {
  let fail = true;
  const f = open(r => (r.method === "POST" ? (fail ? refusal(503, "RUNTIME_UNAVAILABLE", "SECRET") : ok({ linked: true, workspaceName: "Acme Workspace" })) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: CONNECT }));
   expect((await screen.findByTestId("slack-confirm-problem")).textContent).toBe("Linking didn't go through and nothing changed. Try again, or send Rovara a new message in Slack.");
   expect(document.body.textContent).not.toContain("SECRET");
   fail = false;
   fireEvent.click(screen.getByRole("button", { name: CONNECT }));
   await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/account"));
  } finally { f.close(); }
 });
 it("a failed preview says nothing changed and can be tried again", async () => {
  let fail = true;
  const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? (fail ? refusal(503, "RUNTIME_UNAVAILABLE", "SECRET") : ok(pending())) : ok({})));
  try {
   expect(await words("TEMPORARY")).toBe("Linking didn't go through and nothing changed. Try again, or send Rovara a new message in Slack.");
   fail = false;
   fireEvent.click(screen.getByRole("button", { name: "Try again" }));
   expect(await screen.findByTestId("slack-confirm-ready")).toBeTruthy();
  } finally { f.close(); }
 });
 it("while Code serves no such route it says so, with no retry", async () => {
  const f = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? refusal(501, "NOT_ON_CODE_YET", "x") : ok({})));
  try { expect(await words("NOT_ON_CODE_YET")).toBe("Linking your Slack account isn't available yet."); expect(screen.queryByRole("button", { name: "Try again" })).toBeNull(); } finally { f.close(); }
 });
 it("a signed-out browser goes to the normal sign-in, which brings it back to this same path", async () => {
  const f = mount(`/app/account/slack/link/${TOKEN}`, () => ok({}));
  try { await screen.findByTestId("slack-confirm"); } finally { f.close(); }
  const g = mount(`/app/account/slack/link/${TOKEN}`, r => (r.path === PENDING_PATH ? refusal(401, "AUTH_REQUIRED", "Sign in to continue.") : ok({})));
  try {
   await waitFor(() => expect(g.host.signIn).toHaveBeenCalled());
   expect(g.host.signIn).toHaveBeenCalledWith("/app/live", { automatic: true });
  } finally { g.close(); }
 });
});

const PEOPLE = { people: [
 { personId: "1".repeat(64), name: "Maya", slackDisplayName: "Maya R", slackUserMasked: "U0M…ABC", linkedAt: "2026-12-01T10:00:00Z" },
 { personId: "2".repeat(64), slackUserMasked: "U0D…DEF", linkedAt: "2026-12-02T10:00:00Z" },
] };
function mountConnections(role: "owner" | "admin" | "member", people: (r: ApiRequest) => ApiResponse = () => ok(PEOPLE)) {
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/slack" && r.method === "GET") return ok({ workspace: { teamId: TEAM, teamName: "Acme Workspace", state: "connected", connectedAt: AT, connectedBy: { kind: "person", name: "Maya" } } });
  if (r.path === "/v1/app/github/connections") return ok({ installations: [] });
  if (r.path === "/v1/app/linear") return ok({ status: "disconnected" });
  if (r.path.startsWith("/v1/app/company/slack/people")) return people(r);
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
 });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/admin/connections"], children: h(CompanyConnections, { role }) }) }) }), { theme: "light" });
 return { ...f, close() { ui.unmount(); query.clear(); } };
}

describe("Connections: People linked on the Slack card", () => {
 it("an owner or admin sees the count, each member with the Slack name and the date, and Remove", async () => {
  for (const role of ["owner", "admin"] as const) {
   const f = mountConnections(role);
   try {
    const list = await screen.findByTestId("slack-people");
    expect(within(list).getByRole("heading", { name: "People linked: 2" })).toBeTruthy();
    const items = within(list).getAllByTestId("slack-person");
    expect(items[0]!.textContent).toContain("Maya");
    expect(items[0]!.textContent).toContain("Slack account Maya R (U0M…ABC)");
    expect(items[0]!.textContent).toContain("linked Dec 1, 2026");
    expect(items[1]!.textContent).toContain("A teammate");
    expect(items[1]!.textContent).toContain("(U0D…DEF)");
    expect(within(items[0]!).getByRole("button", { name: "Remove Maya's Slack link" })).toBeTruthy();
    expect(within(list).queryByRole("button", { name: /Link|Add|Connect/ })).toBeNull();
    await expectNoAxeViolations(document.body);
   } finally { f.close(); }
  }
 });
 it("says no one has linked yet", async () => {
  const f = mountConnections("owner", () => ok({ people: [] }));
  try {
   const list = await screen.findByTestId("slack-people");
   expect(within(list).getByRole("heading", { name: "People linked: 0" })).toBeTruthy();
   expect(within(list).getByText("No one has linked a Slack account yet.")).toBeTruthy();
  } finally { f.close(); }
 });
 it("a member sees no list and Rovara asks nothing", async () => {
  const f = mountConnections("member");
  try {
   await screen.findByTestId("connections-slack");
   await screen.findByText("Acme Workspace");
   expect(screen.queryByTestId("slack-people")).toBeNull();
   expect(screen.queryByText(/who linked Slack/u)).toBeNull();
   expect(screen.queryByTestId("slack-person-remove")).toBeNull();
   expect(f.request.mock.calls.some(([r]) => r.path.startsWith("/v1/app/company/slack/people"))).toBe(false);
  } finally { f.close(); }
 });
 it("Remove confirms first, deletes that person's link only, and reads the list again", async () => {
  let removed = false;
  const f = mountConnections("admin", r => r.method === "DELETE" ? (removed = true, ok({ unlinked: true })) : ok(removed ? { people: [PEOPLE.people[1]] } : PEOPLE));
  try {
   const first = (await screen.findAllByTestId("slack-person"))[0]!;
   fireEvent.click(within(first).getByTestId("slack-person-remove"));
   expect(within(first).getByTestId("slack-person-confirm").textContent).toContain("Remove this link? Rovara will stop running that Slack account's messages as this person.");
   expect(f.request.mock.calls.filter(([r]) => r.method === "DELETE")).toHaveLength(0);
   fireEvent.click(within(first).getByTestId("slack-person-remove-confirm"));
   await waitFor(() => expect(screen.getByRole("heading", { name: "People linked: 1" })).toBeTruthy());
   expect(f.request.mock.calls.map(([r]) => r).filter(r => r.method === "DELETE")).toEqual([expect.objectContaining({ path: `/v1/app/company/slack/people/${"1".repeat(64)}` })]);
  } finally { f.close(); }
 });
 it("a refused Remove says so in fixed words and keeps the person listed", async () => {
  const f = mountConnections("admin", r => r.method === "DELETE" ? refusal(403, "FORBIDDEN", "SECRET") : ok(PEOPLE));
  try {
   const first = (await screen.findAllByTestId("slack-person"))[0]!;
   fireEvent.click(within(first).getByTestId("slack-person-remove"));
   fireEvent.click(within(first).getByTestId("slack-person-remove-confirm"));
   expect((await within(first).findByTestId("slack-person-error")).textContent).toBe("Only a company owner or admin can remove Slack links.");
   expect(screen.getAllByTestId("slack-person")).toHaveLength(2);
  } finally { f.close(); }
 });
 it("an unreadable list says so and can be tried again, with no server words", async () => {
  const f = mountConnections("owner", () => refusal(503, "RUNTIME_UNAVAILABLE", "SECRET"));
  try {
   expect((await screen.findByTestId("slack-people-error")).textContent).toBe("The company's Slack links could not be read just now; try again.");
   expect(document.body.textContent).not.toContain("SECRET");
  } finally { f.close(); }
 });
});

describe("the People confirm page, in the app", () => {
 const TASK = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", REQ = "33333333-3333-4333-8333-333333333333", PTOKEN = `${TASK}.${REQ}`;
 const PATH = `/v1/app/me/people-confirm/${PTOKEN}`;
 const PENDING_VIEW = { status: "pending", effect: "Change Maya to Viewer.", requestedBy: "Priya", companyName: "Example Co", expiresAt: "2026-12-05T12:10:00Z" };
 const open = (respond: (r: ApiRequest) => ApiResponse) => mount(`/app/people/confirm/${PTOKEN}`, respond);
 const said = async (state: string) => { const box = await screen.findByTestId("people-confirm-words"); expect(box.getAttribute("data-state")).toBe(state); return box.textContent; };

 it("reads the token once, removes it from the address, and shows what the change would do with one Confirm button", async () => {
  const f = open(r => (r.path === PATH ? ok(PENDING_VIEW) : ok({})));
  try {
   expect((await screen.findByTestId("people-confirm-effect")).textContent).toBe("Change Maya to Viewer.");
   expect(screen.getByRole("heading", { name: "Review People change" })).toBeTruthy();
   expect(screen.getByTestId("people-confirm-expires").textContent).toMatch(/\d/);
   expect(screen.getByTestId("people-confirm-by").textContent).toBe("Priya");
   expect(screen.getByTestId("people-confirm-company").textContent).toBe("Example Co");
   expect(screen.queryByText("To cancel, close this page.")).toBeNull();
   expect(f.router.state.location.pathname).toBe("/app/people/confirm");
   expect(writes(f)).toHaveLength(0);
   await expectNoAxeViolations(document.body);
  } finally { f.close(); }
 });
 it("Confirm posts an empty body once and says it is done", async () => {
  const f = open(r => (r.method === "POST" && r.path === PATH ? ok({ status: "COMMITTED" }) : r.path === PATH ? ok(PENDING_VIEW) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));
   expect(await said("done")).toBe("Done. You can close this page.");
   expect(writes(f)).toEqual([expect.objectContaining({ method: "POST", path: PATH, body: {} })]);
  } finally { f.close(); }
 });
 it("Cancel goes Home and sends nothing; with no who-asked from Code that line is left out and the company is the person's own", async () => {
  const f = open(r => (r.path === PATH ? ok({ status: "pending", effect: "Change Maya to Viewer.", expiresAt: "2026-12-05T12:10:00Z" }) : ok({})));
  try {
   await screen.findByTestId("people-confirm-ready");
   expect(screen.queryByTestId("people-confirm-by")).toBeNull();
   expect(screen.getByTestId("people-confirm-company").textContent).toBe("Acme");
   fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
   await waitFor(() => expect(f.router.state.location.pathname).toBe("/app"));
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("says a finished change is complete", async () => {
  const f = open(r => (r.path === PATH ? ok({ status: "complete" }) : ok({})));
  try { expect(await said("complete")).toBe("This People change is already complete."); expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull(); } finally { f.close(); }
 });
 it.each([[404, "REQUEST_NOT_YOURS", "You can't confirm this request."], [409, "REQUEST_CHANGED", "This request changed or expired. Ask for a new one."], [403, "REQUEST_REFUSED", "This request was refused. Open this page from the same browser you signed in with."]] as const)("a %s read says its one fixed sentence", async (status, code, sentence) => {
  const f = open(r => (r.path === PATH ? refusal(status, code, sentence) : ok({})));
  try { expect(await said(code)).toBe(sentence); expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull(); } finally { f.close(); }
 });
 it("a refused Confirm replaces the page with the sentence", async () => {
  const f = open(r => (r.method === "POST" ? refusal(409, "REQUEST_CHANGED", "This request changed or expired. Ask for a new one.") : r.path === PATH ? ok(PENDING_VIEW) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));
   expect(await said("REQUEST_CHANGED")).toBe("This request changed or expired. Ask for a new one.");
  } finally { f.close(); }
 });
 it("a failed Confirm says it did not go through and keeps the button", async () => {
  const f = open(r => (r.method === "POST" ? refusal(503, "RUNTIME_UNAVAILABLE", "SECRET") : r.path === PATH ? ok(PENDING_VIEW) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));
   expect((await screen.findByTestId("people-confirm-problem")).textContent).toBe("That did not go through. Try again shortly.");
   expect(screen.getByRole("button", { name: "Confirm" })).toBeTruthy();
  } finally { f.close(); }
 });
 it("a failed read can be tried again, and a reload with no token says the link can't be read", async () => {
  let fail = true;
  const f = open(r => (r.path === PATH ? (fail ? refusal(503, "RUNTIME_UNAVAILABLE", "SECRET") : ok(PENDING_VIEW)) : ok({})));
  try {
   expect(await said("unavailable")).toContain("Rovara couldn't load this right now. Try again shortly.");
   fail = false;
   fireEvent.click(screen.getByRole("button", { name: "Try again" }));
   expect(await screen.findByTestId("people-confirm-effect")).toBeTruthy();
  } finally { f.close(); }
  const g = mount("/app/people/confirm", () => ok({}));
  try { expect(await said("gone")).toBe("This link is not one Rovara can read. Ask for a new one."); } finally { g.close(); }
 });
 it("a signed-out browser goes to the normal sign-in", async () => {
  const f = open(r => (r.path === PATH ? refusal(401, "AUTH_REQUIRED", "Sign in to continue.") : ok({})));
  try { await waitFor(() => expect(f.host.signIn).toHaveBeenCalled()); } finally { f.close(); }
 });
});
