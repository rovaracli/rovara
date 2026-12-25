// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { StartScreen } from "../../packages/ui/src/screens/onboarding/CompanyScreens.js";
import { SignupScreen } from "../../packages/ui/src/screens/onboarding/SignupScreen.js";
import { OnboardScreen } from "../../packages/ui/src/screens/onboarding/OnboardScreen.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";
import type { ReactElement } from "react";
const me = { developer: { id: "a".repeat(64), name: "Maya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "cloud", nameIsDefault: false }, identities: [] };
const project = { name: "web", description: "Customer fixes", status: "active", latestRevision: 2, repositories: [{fullName: "acme/web", defaultBranch: "main"}], myRole: "maintainer", setup: {status: "failed", failedStep: "Install dependencies failed"}, settings: {setupCommands:["npm ci"],testCommands:["npm test"],devcontainer:null,allowedDomains:[]},createdAt:"2026-10-23T12:00:00.000Z",createdBy:{developerId:"a".repeat(64),name:"Maya"} };
function setup(element: ReactElement, options: { path?:string; solo?:string; funding?:string; member?:boolean; defaultName?:boolean; connected?:boolean; canonicalSave?:string[]; saveStartsCheck?:boolean; theme?:"light"|"dark"; entry?:boolean|"help" } = {}) {
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/companies/funding") return { status: 200, body: { state: options.funding, ownKey: false } };
  if (request.path === "/v1/app/companies/eligibility") return { status: 200, body: { state: options.solo } };
  if (request.path === "/v1/app/companies") return { status: 201, body: { companyId: "org_plg1aaaaaaaaaaaaaaaa" } };
  if (request.path === "/v1/app/me/sign-in-workspace") return { status: 200, body: { name: "Maya" } };
  if(options.canonicalSave&&request.method!=="GET")return {status:200,body:{project:{...project,latestRevision:3,setup:{status:request.method==="PUT"?(options.saveStartsCheck?"checking":"unchecked"):"ready"},settings:{...project.settings,setupCommands:options.canonicalSave}},warnings:[]}};
  if (request.path === "/v1/app/me") return {status:200,body:{...me,developer:{...me.developer,orgRole:options.member?"member":"owner"},org:{...me.org,...(options.funding ? { orgId: "org_plg1aaaaaaaaaaaaaaaa" } : {}),nameIsDefault:options.defaultName??false}}};
  if (request.path === "/v1/app/org/members") return options.member?{status:404,body:{error:{code:"NOT_FOUND",message:"not found"}}}:{status:200,body:{members:[{developerId:"b".repeat(64),name:"Priya",role:"admin",joinedAt:"2026-10-23",identities:[]}]}};
  if (request.path === "/v1/app/github/installations") return {status:200,body:{installations:options.connected===false?[]:[{installationId:55,accountLogin:"acme",accountType:"Organization",repositorySelection:"selected",status:"active"}]}};
  if (request.path.startsWith("/v1/app/github/repositories")) return {status:200,body:{repositories:[{fullName:"acme/web",githubRepositoryId:101,private:true,defaultBranch:"main"}]}};
  if (request.path.startsWith("/v1/app/github/repository-choices")) return {status:200,body:{repositories:[{installationId:55,accountLogin:"acme",fullName:"acme/web",githubRepositoryId:101,private:true,defaultBranch:"main",projects:[]}],incomplete:false}};
  if (request.path === "/v1/app/projects/web") return {status:200,body:project};
  if (request.path.startsWith("/v1/app/agents?")) return {status:200,body:{agents:[]}};
  if (request.path === "/v1/app/org") return {status:200,body:{org:me.org,role:"owner"}};
  return {status:200,body:{project,warnings:[]}};
 });
 const navigate=vi.fn<(url:string)=>void>();f.host.navigate=navigate;if(options.entry)f.host.environment=()=>({publicEntry:true,...(options.entry==="help"?{publicHelp:true}:{})});const query=createQueryClient();
 const ui=renderUi(h(AppHostProvider,{host:f.host,children:h(QueryClientProvider,{client:query,children:h(MemoryRouter,{initialEntries:[options.path??"/app/onboard"],children:element})})}),{theme:options.theme??"light"});
 return {...f,navigate,query,close(){ui.unmount();query.clear();}};
}
it("signup explains the trial and performs no API read",()=>{const f=setup(h(SignupScreen),{entry:true});expect(screen.getByRole("heading",{name:"Start with Rovara"})).toBeTruthy();expect(screen.getByText("Trial eligibility is checked when you connect GitHub.")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Sign up or sign in"}));expect(f.host.signIn).toHaveBeenCalledWith("/app");expect(f.request).not.toHaveBeenCalled();f.close();});
it("a plain member is told to ask an owner or admin, with no request for the admin-only members list",async()=>{const f=setup(h(OnboardScreen),{member:true});await screen.findByText("Only owners and admins can add projects. Ask your organization owner or an admin to add one.");expect(screen.queryByRole("button",{name:"Connect GitHub"})).toBeNull();expect(screen.queryByRole("alert")).toBeNull();expect(screen.queryByRole("button",{name:"Try again"})).toBeNull();await act(async()=>{await new Promise(resolve=>setTimeout(resolve,50));});expect(f.request.mock.calls.map(([r])=>r.path)).toEqual(["/v1/app/me"]);f.close();});
it("verifies an installation and resumes repository selection",async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?github=connected&step=repositories"});await screen.findByRole("heading",{name:"Choose repositories"});expect(screen.getByText("Step 2 of 2")).toBeTruthy();await screen.findByRole("checkbox",{name:/^acme\/web/});f.close();});
it("the old step=setup address shows the project's checklist page, with no commands form",async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?project=web&step=setup"});expect(await screen.findByRole("heading",{name:"Set up web"})).toBeTruthy();expect(screen.getByRole("link",{name:"Open the project"})).toBeTruthy();expect(screen.queryByRole("textbox")).toBeNull();expect(screen.queryByText("Make the environment reproducible for everyone who works on this project.")).toBeNull();f.close();});
it("Code is prechecked but its excluded start is never invented",async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?project=web&step=agents"});expect(await screen.findByRole("checkbox",{name:"Rovara Code"})).toHaveProperty("checked",true);expect(f.request.mock.calls.filter(([r])=>r.path.endsWith("/runs"))).toHaveLength(0);f.close();});
it("shows the exact trial-used explanation",async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?github=trial_used",entry:true});await screen.findByText("This GitHub account already started a free trial for another organization. Return to that workspace or choose your own AI source.");f.close();});
for(const theme of ["light","dark"] as const)it("keeps onboarding accessible in "+theme,async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?github=connected&step=repositories",theme});await screen.findByRole("checkbox",{name:/^acme\/web/});await expectNoAxeViolations(document.body);f.close();});

it("does not trust the connected query when the server has no installation",async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?github=connected",connected:false});await screen.findByRole("heading",{name:"Connect GitHub"});expect(screen.queryByRole("heading",{name:"Choose repositories"})).toBeNull();f.close();});
it("keeps a requested installation pending with honest recovery",async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?github=requested",connected:false,entry:true});await screen.findByText("Waiting for your GitHub admin. Return here after approval and check the connection.");expect(screen.getByRole("button",{name:"Check connection"})).toBeTruthy();f.close();});
it("a ready project can finish without manufacturing a first code session",async()=>{const f=setup(h(OnboardScreen),{path:"/app/onboard?project=web&step=first"});await screen.findByRole("link",{name:"Open project"});expect(screen.queryByRole("button",{name:/Start/})).toBeNull();expect(f.request.mock.calls.some(([r])=>r.path.endsWith("/runs"))).toBe(false);f.close();});





it("offers an editable workspace and commits only on confirmation", async () => {
  const f = setup(h(StartScreen), { path: "/app/start", solo: "eligible", entry: true });
  try {
    const name = await screen.findByLabelText("Workspace name");
    expect(f.request.mock.calls.some(([r]) => r.method === "POST")).toBe(false);
    fireEvent.change(name, { target: { value: "Small tools" } });
    fireEvent.click(screen.getByRole("button", { name: "Create workspace" }));
    await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/app/onboard"));
    expect(f.request.mock.calls.find(([r]) => r.method === "POST")?.[0].body).toMatchObject({ mode: "github", name: "Small tools" });
  } finally { f.close(); }
});
it.each(["paused", "capacity", "verify"])("retains invitations without signup at %s", async solo => {
  const f = setup(h(StartScreen), { path: "/app/start", solo, entry: true });
  try {
    await screen.findByText("Use an access code");
    expect(screen.queryByRole("button", { name: "Create workspace" })).toBeNull();
  } finally { f.close(); }
});

it("discloses setup costs and selects one repository after funding", async () => {
  const f = setup(h(OnboardScreen), { path: "/app/onboard?step=repositories", funding: "granted", entry: true });
  try {
    await screen.findByText(/Setup counts toward your 60 daily machine-minutes/u);
    const repo = await screen.findByRole("radio", { name: /acme\/web/u });
    fireEvent.click(repo);
    expect(screen.getByRole("button", { name: "Create project and check setup" })).toBeTruthy();
    expect(screen.queryByText(/Build the wiki automatically/u)).toBeNull();
  } finally { f.close(); }
});
it.each(["byok", "used", "paused", "capacity", "pending"])("does not offer setup on %s", async funding => {
  const f = setup(h(OnboardScreen), { path: "/app/onboard?step=repositories", funding });
  try {
    await screen.findByRole("button", { name: "Check funding again" });
    expect(screen.queryByRole("button", { name: "Create project and check setup" })).toBeNull();
    expect(f.request.mock.calls.some(([r]) => r.path.includes("/repository-choices"))).toBe(false);
  } finally { f.close(); }
});
