// @vitest-environment jsdom
// Walk polish 1204, admin and account (G1204-26 to G1204-32): audit events in words with the raw ids behind Details, no "Unknown" boxes that nothing can act on,
// the email shown when only a linked sign-in has it, and the one Company settings entry in the admin menu.
import { expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { auditEventWords, auditResultWords, auditSubjectWords } from "../../packages/ui/src/screens/company-admin-read/audit-words.js";
import { ADMIN_SECTIONS } from "../../packages/ui/src/screens/admin/admin-nav.js";
import { audit, reply as adminReply } from "./read-only/company-admin-read/fixtures.js";
import { mount as mountAdmin } from "./read-only/company-admin-read/mount.js";
import { identity, respond } from "./read-only/account-setup-read/fixtures.js";
import { mount as mountAccount } from "./read-only/account-setup-read/mount.js";

it("turns event names into sentences and keeps plain text as it was", () => {
 expect(auditEventWords("company.engine_model_set")).toBe("Chose an AI model for the company");
 expect(auditEventWords("pull_request.opened")).toBe("Opened a pull request");
 expect(auditEventWords("task.something_new_happened")).toBe("Task something new happened");
 expect(auditEventWords("Updated company rules")).toBe("Updated company rules");
 expect(auditSubjectWords("task:aae6b1c2")).toBe("A task");
 expect(auditSubjectWords("rules:company")).toBe("Company rules");
 expect(auditSubjectWords("opaque:xyz")).toBeUndefined();
 expect(auditSubjectWords("payments")).toBe("payments");
 expect(auditSubjectWords("")).toBeUndefined();
 expect(auditResultWords("ok")).toBe("Done");
 expect(auditResultWords("— ok")).toBe("Done");
 expect(auditResultWords("not confirmed")).toBe("Not confirmed");
});
it("the audit table shows the sentence, and the raw name and id only behind Details", async () => {
 const rows = [{ ...audit.records[0]!, id: "aud_0001", action: "company.engine_model_set", subject: "task:aae6b1c2", outcome: "— ok", detail: "free text note from the server" }];
 await mountAdmin("/app/admin/audit", r => r.path.startsWith("/v1/app/company/audit") ? { status: 200, body: { ...audit, records: rows } } : adminReply(r));
 const table = await screen.findByRole("table");
 expect(within(table).getByText("Chose an AI model for the company")).toBeTruthy();
 expect(within(table).getByText("A task")).toBeTruthy();
 expect(within(table).getByText("Done")).toBeTruthy();
 const details = table.querySelector("details") as HTMLDetailsElement;
 expect(details.open).toBe(false);
 expect(details.textContent).toContain("company.engine_model_set");
 expect(details.textContent).toContain("task:aae6b1c2");
 expect(details.textContent).toContain("aud_0001");
 // Free text notes were never shown on this page and are not now: Details holds the event name, what it was about and the record id.
 expect(table.textContent).not.toContain("free text note from the server");
 // Nothing outside Details names the raw event.
 expect((table.textContent ?? "").replace(details.textContent ?? "", "")).not.toContain("company.engine_model_set");
});
// One-plan C.9: the admin overview is gone (/app/admin opens Models and spending), and Company policy is the first page of Policy, listed once.
it("Company policy has one entry in the admin menu, under Policy, and no other section repeats it", () => {
 expect(ADMIN_SECTIONS.find(section => section.id === "policy")?.tabs[0]?.to).toBe("/app/admin/settings");
 expect(ADMIN_SECTIONS.flatMap(section => section.tabs).filter(tab => tab.to === "/app/admin/settings")).toHaveLength(1);
});
it("the Account page shows the email of a linked sign-in when the account read has none, and has no 'Unknown' rows", async () => {
 const withoutEmail = { ...identity, identities: [{ provider: "github", email: "priya@example.com", login: "priya-dev", linkedAt: "2026-11-01T00:00:00Z", lastSignInAt: "2026-11-02T00:00:00Z" }] };
 const f = mountAccount("/app/account", r => r.path === "/v1/app/me" ? { status: 200, body: withoutEmail } : respond(r));
 await screen.findByText("priya-dev");
 expect(screen.getAllByText(/priya@example\.com/).length).toBeGreaterThan(0);
 expect(screen.queryByText("Email")).toBeNull();
 expect(screen.queryByText("Other companies")).toBeNull();
 expect(screen.queryAllByRole("img", { name: "Unknown" })).toHaveLength(0);
 f.close();
});
it("an Account with no email anywhere shows no email row at all", async () => {
 const f = mountAccount("/app/account", r => r.path === "/v1/app/me" ? { status: 200, body: { ...identity, identities: [] } } : respond(r));
 await screen.findByText("priya-dev");
 expect(screen.queryByText("Email")).toBeNull();
 expect(screen.queryAllByRole("img", { name: "Unknown" })).toHaveLength(0);
 f.close();
});
