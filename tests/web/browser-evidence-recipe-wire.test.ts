// TE-H1: what the Settings card sends is what Code's own schemas read. The card builds the recipe in the form (`recipeOf`) and Cloud's route rebuilds the PUT body (`saveBody`); both are checked here against Code's strict
// recipe schema and Code's route contract, as vendored (`@preplabsai/rovara-contracts`), including the multi-repository `repository` member and a recipe's members the card does not edit.
import { describe, expect, it } from "vitest";
import { BrowserEvidenceRecipeSchema } from "@preplabsai/rovara-contracts/browser-evidence";
import { ProjectBrowserEvidenceDeleteRequestSchema, ProjectBrowserEvidenceSaveRequestSchema, ProjectBrowserEvidenceViewSchema, ROUTES } from "@preplabsai/rovara-contracts/code-api";
import { deleteBody, saveBody, viewOf } from "../../packages/cloud-server/src/browser-evidence-routes.js";
import { recipeOf } from "../../packages/ui/src/screens/project/BrowserEvidenceForm.js";

const draft = (repository: string) => ({ command: "npm run dev", port: "3000", ready: "", repository, pages: [{ key: 1, path: "/pricing", files: "src/pricing/**\napp/pricing/page.tsx" }] });
const routeRows = ROUTES.filter((route) => route.path === "/v1/app/projects/{project}/browser-evidence").map((route) => route.method).sort();

describe("the recipe the card sends, read by Code's own schemas", () => {
  it("Code serves the route for all three methods", () => {
    expect(routeRows).toEqual(["DELETE", "GET", "PUT"]);
  });

  it("the writes are the web app's own (Code's webAppOnly), which is the client Cloud calls as", () => {
    const rows = ROUTES.filter((route) => route.path === "/v1/app/projects/{project}/browser-evidence");
    expect(rows.filter((route) => (route as { webAppOnly?: boolean }).webAppOnly === true).map((route) => route.method).sort()).toEqual(["DELETE", "PUT"]);
  });

  it.each([["one repository", "web"], ["several repositories, one chosen", "api"]])("a recipe for %s is a recipe Code reads", (_name, repository) => {
    const made = recipeOf(draft(repository), undefined, repository === "web" ? ["web"] : ["web", "api"]);
    if ("problem" in made) throw new Error(made.problem);
    expect(made.recipe["repository"]).toBe(repository);
    expect(BrowserEvidenceRecipeSchema.safeParse(made.recipe).success).toBe(true);
    const body = saveBody({ requestId: "request-0001", expectedVersion: 0, recipe: made.recipe });
    expect(ProjectBrowserEvidenceSaveRequestSchema.safeParse(body).success).toBe(true);
  });

  it("keeps the members the card does not edit, and Code still reads the recipe", () => {
    const saved = { startCommand: "npm start", port: 4000, repository: "web", framework: "nextjs", mask: [".account-email"], routes: [{ path: "/pricing", files: ["old/**"] }] } as const;
    const made = recipeOf(draft("web"), saved as never, ["web"]);
    if ("problem" in made) throw new Error(made.problem);
    expect(made.recipe).toMatchObject({ framework: "nextjs", mask: [".account-email"], startCommand: "npm run dev", port: 3000 });
    expect(BrowserEvidenceRecipeSchema.safeParse(made.recipe).success).toBe(true);
  });

  it("asks for the repository when the project has several, as Code does", () => {
    expect(recipeOf(draft(""), undefined, ["web", "api"])).toEqual({ problem: "Choose the repository the app lives in." });
    // One repository: Code takes a recipe with none named.
    const one = recipeOf(draft(""), undefined, ["web"]);
    expect("recipe" in one && BrowserEvidenceRecipeSchema.safeParse(one.recipe).success).toBe(true);
  });

  it("a removal body and Code's answers read both ways", () => {
    expect(ProjectBrowserEvidenceDeleteRequestSchema.safeParse(deleteBody({ requestId: "request-0002", expectedVersion: 3 })).success).toBe(true);
    for (const view of [{ version: 0 }, { version: 2, recipe: { startCommand: "npm run dev", port: 3000, repository: "web", routes: [{ path: "/", files: ["app/**"] }] }, updatedAt: "2026-12-10T12:00:00.000Z" }]) {
      expect(ProjectBrowserEvidenceViewSchema.safeParse(view).success).toBe(true);
      expect(viewOf(view)).toBeDefined();
    }
  });
});
