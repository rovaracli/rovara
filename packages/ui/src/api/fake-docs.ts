// A project's fake documentation addresses (JOURNEY-CLOUD 1213; Code FAKES-PROD, through packages/cloud-server/src/fake-docs-routes.ts): the outside services Rovara saw in the project's code, and the documentation page an administrator named
// for each so Rovara can draft a fake of it (still approved by a person). Anyone with a role on the project reads; Code says who may name a page (`canEdit`).
import { useMemo } from "react";
import { z } from "zod";
import { useAppHost } from "../host.js";
import { createApiClient } from "./client.js";

export const FakeDocsViewSchema = z.object({
 canEdit: z.boolean(),
 services: z.array(z.object({ host: z.string(), name: z.string() })).max(200),
 docs: z.array(z.object({ host: z.string(), url: z.string(), at: z.string().optional() })).max(200),
});
export type FakeDocsView = z.infer<typeof FakeDocsViewSchema>;
export const fakeDocsKey = (project: string) => ["fake-docs", project] as const;
const path = (project: string) => "/v1/app/projects/" + encodeURIComponent(project) + "/fake-docs";

export function useFakeDocsApi() {
 const host = useAppHost();
 return useMemo(() => {
  const api = createApiClient(host);
  return {
   read: (project: string): Promise<FakeDocsView> => api.get(path(project), FakeDocsViewSchema),
   /** Sent once; Code's refusal (not allowed, an address it cannot use) reaches the person in Code's words. */
   async save(project: string, body: { host: string; url: string }): Promise<FakeDocsView> {
    const result = await api.send("PUT", path(project), body, FakeDocsViewSchema, { retry: "never" });
    if (result.kind !== "done") throw new Error("Saving the address needs confirmation");
    return result.value;
   },
  };
 }, [host]);
}
