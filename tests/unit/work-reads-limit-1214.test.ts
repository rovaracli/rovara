// 12-14 beta: Today took 10-14 s because it asked Code for a page of 50 rows (about 150 ms a row for the row views) and draws 20. `GET /v1/app/sessions?limit=N` asks Code for N rows: Today sends 20, every other reader sends nothing and still gets 50.
import { describe, expect, it } from "vitest";
import { WORK_READS } from "../../packages/cloud-server/src/work-reads.js";
import type { RouteContext } from "../../packages/cloud-server/src/routes.js";

const listRoute = WORK_READS.find((route) => route.method === "GET" && route.path.test("/sessions"))!;
const row = (n: number) => ({ taskId: `11111111-1111-4111-8111-${String(n).padStart(12, "0")}`, title: `Task ${String(n)}`, project: "payments", status: "SUCCEEDED", createdAt: "a", updatedAt: "b" });
const ask = async (search: string, rows = 50, nextCursor?: string) => {
  const paths: string[] = [];
  const answer = await listRoute.answer({
    client: { json: async (_session: unknown, path: string) => { paths.push(path); return { tasks: Array.from({ length: rows }, (_, at) => row(at + 1)), ...(nextCursor === undefined ? {} : { nextCursor }) }; } },
    session: { access: { developerId: "d".repeat(64) } },
    query: new URLSearchParams(search),
    work: { startedBy: async () => [] },
  } as unknown as RouteContext);
  return { answer, paths };
};
const tasksOf = (body: unknown) => (body as { tasks: unknown[]; next?: string });

describe("GET /v1/app/sessions ?limit= (Today asks for the 20 rows it draws)", () => {
  it("asks Code for the limit it was given, no cost, and answers no more rows than that", async () => {
    const { answer, paths } = await ask("limit=20", 25, "after-20");
    expect(paths).toEqual(["/v1/dev/tasks?detail=1&limit=20&money=0"]);
    expect(answer.status).toBe(200);
    expect(tasksOf(answer.body).tasks).toHaveLength(20);
    // "Show more" still has its cursor.
    expect(tasksOf(answer.body).next).toBe("after-20");
  });

  it("is the page of 50 when no limit is sent (the Tasks page and every other reader), and when 50 is sent", async () => {
    for (const search of ["", "limit=50"]) {
      const { answer, paths } = await ask(search);
      expect(paths).toEqual(["/v1/dev/tasks?detail=1&limit=50&money=0"]);
      expect(tasksOf(answer.body).tasks).toHaveLength(50);
    }
  });

  it("passes a cursor on with the limit (the page after the first)", async () => {
    const { paths } = await ask("limit=20&cursor=after-20", 20);
    expect(paths).toEqual(["/v1/dev/tasks?detail=1&limit=20&money=0&cursor=after-20"]);
  });

  it("refuses a limit that is not a whole number from 1 to 50, without asking Code", async () => {
    for (const bad of ["0", "51", "500", "1000", "-1", "1.5", "1e1", "abc", "20abc", " 20", "020", ""]) {
      const { answer, paths } = await ask("limit=" + encodeURIComponent(bad));
      expect(answer.status, `limit=${bad}`).toBe(400);
      expect(answer.body, `limit=${bad}`).toMatchObject({ error: { code: "CONFIG_INVALID" } });
      expect(paths, `limit=${bad}`).toEqual([]);
    }
  });
});
