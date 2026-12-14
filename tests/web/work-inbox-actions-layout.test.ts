// @vitest-environment jsdom
// ACTIONS-LAYOUT round: where the restored live controls sit. Layout pins only; the send, lock and authority rules stay in work-inbox-action-complete.test.ts.
import { afterEach, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { sceneReplies, unitScenes } from "./support/work-inbox-scenes.js";
import { ID } from "./support/work-fixture.js";
const closes: Array<() => void> = [];
afterEach(() => { closes.splice(0).forEach(close => close());localStorage.clear(); });
function mount(route: string, scene = "work-all", outcome: ApiResponse = { status: 200, body: {} }) {
 const replies: Record<string, ApiResponse> = { ...sceneReplies(unitScenes.find(item => item.id === scene)!), "/v1/app/me": { status: 200, body: meFixture() } };
 const f = fakeHost(async input => input.method !== "GET" ? outcome : replies[input.path.split("?")[0]!] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } });
 const query = createQueryClient(), nav = AppNavReaderSchema.parse(replies["/v1/app/nav"]!.body);
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [route] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }));
 closes.push(() => { view.unmount();router.dispose();query.clear(); });
 return { ...f, view };
}
const precedes = (first: Element, second: Element) => (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
it("each lesson's Keep, Edit and Drop are one radio group in one row, with Undo after a choice and Send at the foot", async () => {
 mount("/app/live?task=lessons%3Aweb", "work-lessons-batch");
 const batch = await screen.findByTestId("lesson-batch");
 const choice = batch.querySelector("fieldset.rv-lesson-choice")!;
 expect(within(choice as HTMLElement).getAllByRole("radio").map(radio => radio.getAttribute("name"))).toEqual(["lesson-les_pend0001", "lesson-les_pend0001", "lesson-les_pend0001"]);
 expect(within(choice as HTMLElement).queryByRole("button", { name: "Undo" })).toBeNull();
 fireEvent.click(within(batch).getByRole("radio", { name: /Keep/u }));
 expect(within(choice as HTMLElement).getByRole("button", { name: "Undo" })).toBeTruthy();
 const send = batch.querySelector(".rv-lesson-send")!;
 expect(within(send as HTMLElement).getByRole("button", { name: "Send decision" })).toBeTruthy();
 expect(precedes(choice, send)).toBe(true);
});
it("the checking notice and its exit line sit before the page", async () => {
 const route = "/app/live?task=" + ID.plan, person = meFixture();
 localStorage.setItem("rovara:queue-action:" + JSON.stringify([person.org.orgId, person.developer.id, "task:" + ID.plan]), JSON.stringify({ request: { method: "POST", path: "/v1/app/inbox/read", body: { ids: ["x"], requestId: "held" } }, startedAt: new Date(Date.now() - 600001).toISOString() }));
 mount(route, "work-all");
 const link = await screen.findByRole("link", { name: "Open the task to check" });
 const notice = document.querySelector(".rv-outcome")!, exit = link.closest("p")!, page = document.querySelector(".rv-qp")!;
 expect(notice.parentElement).toBe(page.parentElement);expect(exit.parentElement).toBe(page.parentElement);
 expect(precedes(notice, exit)).toBe(true);expect(precedes(exit, page)).toBe(true);
});
