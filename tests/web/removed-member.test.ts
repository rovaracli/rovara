// @vitest-environment jsdom
import { createHash } from "node:crypto";
import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/dom";
import { MemoryRouter } from "react-router";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, createCloudHandler } from "../../packages/cloud-server/src/index.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SignedOutRoute } from "../../packages/ui/src/screens/signed-out/SignedOutRoute.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

/** The sign-in binding cookie of the browser that started `state` (handler.ts SIGNIN-BIND). */
const digest = (text: string) => createHash("sha256").update(text).digest("base64url");
const bindCookie = (state: string) => `__Host-rovara_cloud_signin_${digest(`signin-bind-name.${state}`).slice(0, 12)}=${digest(`signin-bind.${state}`)}`;

it("after a refused sign-in the person lands on the sign-in page, accessible, without revealing company or sign-in details", async () => {
  const store = new LocalSessionStore(undefined, { environment: {} });
  const fetch = vi.fn<typeof globalThis.fetch>();
  const client = new CodeClient({ baseUrl: "https://code.example.test", clientId: "rovara-cloud", clientSecret: "test", redirectUri: "https://cloud.example.test/callback", scopes: "projects:members", fetch });
  const handle = createCloudHandler({ client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "private-company-id", name: "PRIVATE_COMPANY", plan: "test" }, callbackPath: "/callback", secureCookies: true });
  await store.putPending("private-state", { verifier: "private-verifier", returnTo: "/app/projects/private-project", at: Date.now() });
  const result = await handle({ method: "GET", path: "/callback", query: new URLSearchParams({ state: "private-state", error: "access_denied", error_description: "PRIVATE_PROVIDER_TEXT" }), headers: { cookie: bindCookie("private-state") } });
  // A redirect to the app's own sign-in page, not a page of Cloud's own: no body, no cookie, only a fixed reason and the way back.
  expect(result!.status).toBe(302);
  expect(result!.body).toBe("");
  expect(result!.headers["set-cookie"]).toMatch(/^__Host-rovara_cloud_signin_[A-Za-z0-9_-]{12}=; .*Max-Age=0$/u); // only the spent sign-in binding, never a session
  const location = result!.headers.location!;
  expect(location).toBe("/app/sign-in?reason=refused&return_to=%2Fapp%2Fprojects%2Fprivate-project");
  for (const value of ["private-company-id", "PRIVATE_COMPANY", "private-state", "private-verifier", "PRIVATE_PROVIDER_TEXT", "access_denied"]) expect(location).not.toContain(value);
  expect(fetch).not.toHaveBeenCalled();
  // That page is the app's: it says it in the app's words and offers the sign-in again.
  const host = { ...fakeHost().host, signInOffer: async () => ({ slack: true, github: true }) };
  const ui = renderUi(h(AppHostProvider, { host, children: h(MemoryRouter, { initialEntries: [location], children: h(SignedOutRoute) }) }));
  try {
    expect(await screen.findByRole("button", { name: "Sign in with GitHub" })).toBeTruthy();
    expect(screen.getByTestId("signed-out-message").textContent).toBe("Rovara didn't accept that sign-in. Try again, or sign in another way.");
    expect(document.body.textContent).not.toContain("no longer a member");
    await expectNoAxeViolations(ui.container);
  } finally { ui.unmount(); }
});
