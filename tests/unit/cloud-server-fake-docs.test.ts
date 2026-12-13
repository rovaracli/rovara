// The fake documentation settings proxy (JOURNEY-CLOUD 1213): Cloud hands on only the members it reads from Code's answer, refuses a project name Code would never take, and refuses a body that is not `{ host, url }`.
import { describe, expect, it } from "vitest";
import { FAKE_DOCS_ANSWERS, FAKE_DOCS_ROUTES, fakeDocsView } from "../../packages/cloud-server/src/fake-docs-routes.js";

describe("fake documentation addresses", () => {
  it("keeps only the members it reads, and drops the request id and anything else", () => {
    expect(fakeDocsView({ requestId: "r1", canEdit: true, secret: "x", services: [{ host: "api.a.example", name: "A", extra: 1 }], docs: [{ host: "api.a.example", url: "https://docs.a.example/api", at: "2026-12-13T10:00:00.000Z", more: 2 }] }))
      .toEqual({ canEdit: true, services: [{ host: "api.a.example", name: "A" }], docs: [{ host: "api.a.example", url: "https://docs.a.example/api", at: "2026-12-13T10:00:00.000Z" }] });
    expect(fakeDocsView({ canEdit: "yes", services: [], docs: [] })).toBeUndefined();
    expect(fakeDocsView(undefined)).toBeUndefined();
  });
  it("refuses a project name Code would never take and a save that is not { host, url }, without asking Code", async () => {
    const [get, put] = FAKE_DOCS_ROUTES;
    const asked: string[] = [];
    const client = { json: async (_session: unknown, path: string) => { asked.push(path);return {}; } };
    const base = { client, session: {} } as never;
    expect(await get!.answer({ ...(base as object), params: ["../x"] } as never)).toBe(FAKE_DOCS_ANSWERS.notFound);
    expect(await put!.answer({ ...(base as object), params: ["payments"], body: { host: "api.a.example" } } as never)).toBe(FAKE_DOCS_ANSWERS.invalid);
    expect(await put!.answer({ ...(base as object), params: ["payments"], body: { host: "api.a.example", url: "https://docs.a.example/api", extra: 1 } } as never)).toBe(FAKE_DOCS_ANSWERS.invalid);
    expect(asked).toEqual([]);
  });
});
