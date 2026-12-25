import { appHeaders, type AppEnvironment } from "./headers.js";
import type { AppResponse } from "./assets.js";

/** `entry` is the public signup switch itself: the public pages exist only while it is on, and a live campaign state never turns it off (the pages then say why). */
export interface PublicPolicy { entry: boolean; signup: boolean; allowance: boolean; analytics: boolean; capacity?: boolean; email?: string }
export function publicPolicy(env: Readonly<Record<string, string | undefined>>): PublicPolicy {
 const signup = env.ROVARA_PUBLIC_SIGNUP === "on", email = env.ROVARA_SUPPORT_EMAIL?.trim();
 const allowance = signup && env.ROVARA_PUBLIC_GRANTS === "on" && (env.CLOUD_ROVARA_AI_ALLOWANCE_USD ?? "50") === "50";
 return { entry: signup, signup, allowance, analytics: env.ROVARA_FUNNEL === "on",
  ...(email !== undefined && email.length <= 254 && /^[a-z0-9_.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/iu.test(email) ? { email } : {}) };
}

/** A flag alone cannot promise a live grant. An unavailable campaign leaves existing access usable. */
export async function livePublicPolicy(policy: PublicPolicy, status: () => Promise<string | undefined>): Promise<PublicPolicy> {
 if (!policy.allowance) return { ...policy, signup: false };
 const current = await status().catch(() => undefined);
 return current === "pending" ? policy : { ...policy, signup: false, allowance: false, capacity: current === "capacity" };
}

const style = `
*{box-sizing:border-box}html{scroll-padding:2rem;--ink:#101e36;--blue:#164fdf;--soft:#f3f7ff;--line:#d9e1ed;--sub:#45566e}
body{margin:0;color:var(--ink);font:17px/1.62 system-ui,sans-serif;overflow-wrap:anywhere}
a{color:var(--blue);text-underline-offset:4px}a:hover{text-decoration-thickness:2px}
:focus-visible{outline:3px solid #9d4800;outline-offset:5px;border-radius:3px}
header,footer,main{width:min(1140px,90%);margin:auto}
header,footer,nav,.actions,.brand,.hero{display:flex;align-items:center;flex-wrap:wrap;gap:1.5rem}
header,footer{padding:1.4rem 0;justify-content:space-between;font-size:.94rem}
header{border-bottom:1px solid var(--line)}footer{border-top:1px solid var(--line);margin-top:4.5rem}
nav a,.brand{font-weight:600;text-decoration:none;color:var(--ink)}
nav a:hover,[aria-current]{color:var(--blue);text-decoration:underline}
.brand{gap:.6rem;font-size:1.38rem;letter-spacing:-.04em}
.skip{position:absolute;transform:translateY(-200%);background:white;padding:8px}.skip:focus{transform:none}
main{padding-top:clamp(3rem,7vw,6rem)}
h1,h2,h3,p,ol,blockquote{margin:0}h1,h2,h3{line-height:1.12;letter-spacing:-.025em;text-wrap:balance}
h1{font-size:clamp(2.2rem,4.65vw,3.8rem);max-width:19ch}h1 span{color:var(--blue);display:block}
h2{font-size:clamp(1.45rem,3vw,2.1rem)}h3{font-size:1.23rem}
p{color:var(--sub);margin-top:1rem;max-width:68ch}
.eyebrow,small,.num{font:600 .78rem/1.5 ui-monospace,monospace;letter-spacing:.07em;text-transform:uppercase;color:var(--blue)}
.eyebrow{margin:0 0 1.1rem}.hero{justify-content:space-between}.hero section{flex:1 1 560px}
.hero p:not(.eyebrow){font-size:1.15rem;max-width:48ch}
.actions{margin-top:1.8rem;gap:1rem 1.5rem;font-weight:600}
.cta,button{display:inline-block;background:var(--blue);border:0;color:white;padding:.76rem 1.16rem;border-radius:8px;text-decoration:none;font:inherit;font-weight:600;cursor:pointer}
.cta:hover,button:hover{background:#0938af}[hidden]{display:none}select{font:inherit;border:1px solid #8090ab;border-radius:6px;padding:.35rem .6rem;background:white;color:var(--ink)}
.diagram{flex:1 1 345px;max-width:460px;width:100%;height:auto;margin:auto}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr));gap:1.8rem;margin-top:4.5rem}
.grid section{border-top:1px solid var(--line);padding-top:1.4rem}
.num{display:block;margin-bottom:1rem}.grid h2{font-size:1.53rem}.grid p,.grid a{font-size:1rem}.grid a{display:inline-block;margin-top:1.4rem}
.offer{background:var(--soft);padding:clamp(1.4rem,4vw,3.3rem);border-radius:16px}.offer h1{max-width:24ch}
.article{display:grid;grid-template-columns:minmax(0,2fr) minmax(200px,1fr);gap:8%;align-items:start;margin-top:3rem}
.article aside{grid-row:1;grid-column:2;position:sticky;top:2rem;padding-left:1.6rem;border-left:1px solid var(--line)}
.article aside a{display:block;width:fit-content;margin:.55rem 0}.article article{grid-column:1;grid-row:1}
article section+section{border-top:1px solid var(--line);margin-top:2rem;padding-top:2rem}
article h3{margin-top:1.6rem}blockquote{padding:1rem 1.4rem;border-left:3px solid var(--blue);background:var(--soft);margin-top:1.1rem}
ul{padding-left:1.25rem}li+li{margin-top:.6rem}
.help,details{margin-top:2.5rem;border-top:1px solid var(--line);padding-top:1.6rem}
details{width:100%;margin-top:0}summary{cursor:pointer;font-weight:600}button{margin:.8rem .4rem 0 0;font-size:.94rem}
output{display:block;white-space:pre-line}.help output:not(:empty){background:var(--soft);font-family:monospace;padding:1rem;margin-top:.8rem}
@media(max-width:820px){.article{display:flex;flex-direction:column;gap:2rem}.article aside{position:static}.diagram{max-width:390px}.grid{margin-top:2.6rem}}
@media(max-width:580px){header,footer,nav{gap:.85rem}nav{font-size:.88rem}header nav{width:100%;justify-content:space-between}.actions{align-items:flex-start;flex-direction:column}.hero{gap:2rem}footer{margin-top:2.8rem}}
`;

// Fixed scripts only. The optional mailbox never enters JavaScript or a pre-filled message.
const script = `
const output=document.querySelector('#summary');
document.querySelector('#preview')?.addEventListener('click',()=>{
 output.textContent='Rovara Cloud · quickstart v1\\nStage · '+document.querySelector('#stage').value+'\\nTime · '+new Date().toISOString();
 document.querySelector('#copy').hidden=false;
});
document.querySelector('#copy')?.addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(output.textContent);document.querySelector('#copied').textContent='Copied.'}
 catch{document.querySelector('#copied').textContent='Select the text above to copy it.'}
});
const statusLine=document.querySelector('#metrics');
if(statusLine){
 const surface=document.body.dataset.page;
 const send=async event=>{
  const source=new URLSearchParams(location.search).get('utm_source')==='producthunt'?'producthunt':'direct';
  const body=JSON.stringify({event,surface,source});
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body)));
  const hash=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const result=await fetch('/v1/funnel',{method:'POST',credentials:'same-origin',redirect:'error',keepalive:true,headers:{'content-type':'application/json','x-amz-content-sha256':hash},body});
  if(!result.ok)throw Error();
 };
 const on=()=>document.cookie.split('; ').includes('rovara_metrics=on');
 const choice=()=>{statusLine.textContent=on()?'Measurement is on in this browser.':'Measurement is off in this browser.'};
 const track=event=>{if(on())void send(event).catch(()=>{})};
 const visible=()=>{if(document.visibilityState==='visible'){track('landing_viewed');document.removeEventListener('visibilitychange',visible)}};
 document.addEventListener('visibilitychange',visible);visible();choice();
 for(const button of document.querySelectorAll('[data-choice]'))button.addEventListener('click',async()=>{
  try{await send(button.dataset.choice);choice();visible()}catch{statusLine.textContent='Could not save this choice. Try again.'}
 });
 for(const link of document.querySelectorAll('[data-track]'))link.addEventListener('click',()=>track(link.dataset.track));
}
`;

const logo = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#245bea"/><path d="M9 24V8h8a5 5 0 0 1 2 9.6L24 24h-6l-5-7v7zm4-12v3h4a1.5 1.5 0 0 0 0-3z" fill="#fff"/></svg>`;
const diagram = `<svg class="diagram" viewBox="0 0 420 396" aria-hidden="true" fill="none">
<defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1" fill="#c5d4f3"/></pattern></defs>
<rect width="420" height="396" rx="24" fill="#f3f7ff"/><rect width="420" height="396" rx="24" fill="url(#dots)"/>
<g stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M67 71V329" stroke="#a5baed"/><path d="M67 71C67 140 134 87 134 162V242C134 309 67 262 67 329" stroke="#245bea"/>
<g fill="white" stroke="#245bea"><circle cx="67" cy="71" r="13"/><circle cx="134" cy="158" r="13"/><circle cx="134" cy="238" r="13"/><circle cx="67" cy="329" r="13"/></g>
<g stroke="#245bea"><path d="M62 71h10m-5-5v10M129 158h10M129 238h10m-5-5v10"/><circle cx="67" cy="329" r="5"/></g></g>
<g font-family="system-ui,sans-serif" font-size="20" font-weight="600" fill="#101e36"><text x="105" y="78">Describe the task</text><text x="168" y="165">Review the plan</text><text x="168" y="245">Inspect the diff</text><text x="105" y="336" fill="#164fdf">Read the checks</text></g></svg>`;
const signup = (p: PublicPolicy) => `<a class="cta" href="/app/signup" data-track="signup_started">${p.signup ? "Continue with GitHub" : "Sign in to Rovara"} →</a>`;
const offer = (p: PublicPolicy) => p.allowance
 ? "Eligible GitHub users can get up to $50 in Rovara AI usage once, subject to availability. The workspace shares the balance. It never renews."
 : p.capacity ? "The current trial allocation is full. Check again later or sign in to an existing workspace."
 : p.signup ? "Check your workspace for available AI funding before starting work. Credit is subject to eligibility and capacity."
 : "Self-service signup is paused. Existing users can sign in and teammates can use their invitation links.";
const contact = (p: PublicPolicy, label: string) => p.email === undefined ? "" : `<a href="mailto:${p.email}" data-track="support_opened">${label}</a>`;
// A help link goes to the support section, which exists only when there is a private address to give. With none set, no help link is drawn anywhere.
const helpLink = (p: PublicPolicy) => p.email === undefined ? "" : '<a href="/docs/quickstart#support" data-track="support_opened">Get help</a>';
function home(p: PublicPolicy): string {
 return `<div class="hero"><section><p class="eyebrow">Rovara Cloud / GitHub</p>
 <h1>Give Rovara a GitHub task. <span>See what changed and which checks ran.</span></h1>
 <p>Choose a repository, describe a small change and review the plan when asked. Open Proof to see what passed, what failed and what Rovara couldn’t verify.</p>
 <div class="actions">${signup(p)}<a href="/docs/quickstart">Read the quickstart</a></div></section>${diagram}</div>
 <div class="grid">
 <section><span class="num">01 / Access</span><h2>Choose one repository</h2><p>Signing in identifies you. You grant the GitHub App repository access separately and can limit it to the project you choose.</p><a href="/docs/quickstart#connect">Review access</a></section>
 <section><span class="num">02 / Decisions</span><h2>Keep control of the change</h2><p>Answer questions, review requested approvals and inspect the diff before you merge. A passing test covers only what it checked.</p><a href="/docs/quickstart#proof">How to read Proof</a></section>
 <section><span class="num">03 / Cost</span><h2>Know your limits</h2><p>${offer(p)}</p><a href="/pricing">See pricing and limits</a></section></div>`;
}

function pricing(p: PublicPolicy): string {
 return `<section class="offer"><p class="eyebrow">Pricing / Solo beta</p>
 <h1>${p.allowance ? "One AI allowance for your workspace." : "Start with one repository."}</h1>
 <p>${offer(p)} The solo beta requires no card. Rovara won’t charge you automatically.</p><div class="actions">${signup(p)}<a href="#limits">See the limits ↓</a></div></section>
 <div class="grid">
 <section><h2>Eligibility</h2><p>Use a verified primary email and the same GitHub account for sign-in and App authorization. One person can create one solo workspace. An organization may require administrator approval.</p><p>A previous trial, reinstall or new team member won’t unlock more credit.</p></section>
 <section id="keys"><h2>Bring your own key</h2><p>Where enabled, choose and validate your own provider in AI settings. Your provider may bill you directly. Hosted limits still apply. There’s no automatic switch to your key.</p><a href="/docs/quickstart#cost">Manage spending</a></section>
 <section><h2>Team pilot</h2><p>Try a real workflow with your team. Access and terms are arranged separately.</p>${p.email === undefined ? helpLink(p) : contact(p, "Ask about a team pilot")}</section></div>
 <div class="article"><article><section id="limits"><h2>Solo beta limits</h2><p>Each workspace can use one repository, one project and one running job at a time. The following daily limits reset at 00:00 UTC.</p>
 <ul><li>Three setup attempts and five new tasks per workspace.</li><li>60 machine-minutes per workspace, shared across setup, tasks and retries.</li><li>600 machine-minutes across the beta, with up to five workers at once.</li></ul>
 <p>Work may wait for capacity or stop sooner if a project or platform limit applies.${p.allowance ? " The initial cohort has room for up to 40 funded workspaces, with at most 20 new grants per UTC day." : ""}</p></section>
 <section><h2>What uses the balance?</h2><p>AI calls during setup, planning, coding, review and retries can use credit even when a task fails. Estimates can change as Rovara reads more files or needs another attempt. Machine time is measured separately.</p>
 <p>Check AI spending for usage and limits. A spending limit does not add credit. ${p.allowance ? "Watch for a warning at 80% usage. " : ""}If the next call won’t fit, sponsored work stops. Review the remaining balance before deciding whether to use your own provider.</p>
 <a href="/docs/quickstart#disconnect">Disconnect GitHub</a></section></article></div>`;
}

function quickstart(p: PublicPolicy): string {
 return `<p class="eyebrow">Rovara Cloud / Quickstart v1</p><h1>Run your first task and check the result</h1>
 <p>Hosted beta · 24 December 2026 · All steps run in your browser.</p>
 <div class="article"><aside aria-label="On this page"><small>On this page</small>
 ${[["account","Sign in"],["connect","Connect GitHub"],["setup","Prepare the project"],["cost","Check spending"],["task","Start a task"],["proof","Read Proof"],["disconnect","Remove access"],...(p.email === undefined ? [] : [["support","Get help"]])].map(([id,title])=>`<a href="#${id}">${title}</a>`).join("")}</aside>
 <article><section id="account"><h2>1. Choose your account</h2><p>Pick a small, nonempty GitHub repository you control with a test command you know works. If you have a team invitation, open it first. You can belong to one workspace at a time.</p>
 <p>${p.signup ? "Continue with GitHub, check your account and confirm the workspace name. If verification is missing, verify your primary email in GitHub and sign in again." : offer(p)}</p>
 <p>Wrong account? Sign out of Rovara and choose the right GitHub account when you sign in. Allow first-party cookies and finish sign-in in the same browser.</p><div class="actions">${signup(p)}</div></section>
 <section id="connect"><h2>2. Connect GitHub</h2><p>Choose <strong>Connect GitHub</strong>. Review the requested permissions on GitHub and use <strong>Only select repositories</strong> to grant access to one repository. For an existing installation, check the account and selected repositories.</p>
 <p>An organization administrator may need to approve the installation. If the list looks empty, clear your search, check the selected account and <a href="https://github.com/settings/installations">review your GitHub installations</a>. Refresh the list after approval.</p></section>
 <section id="setup"><h2>3. Prepare the project</h2><p>Select the repository and confirm the project name. Check the setup estimate and AI funding before creating the project. <strong>Get ready</strong> can use machine time and AI while it checks the environment.</p><p>Check setup for missing packages, network requests or commands. Use the designated secret field for credentials. Keep secrets out of task descriptions and support messages.</p></section>
 <section id="cost"><h2>4. Check spending</h2><p>Open AI spending to see your workspace balance and limits when your role permits it. Planning, setup and unsuccessful runs may still consume usage. Review an updated estimate before continuing. If funding runs out, an authorized administrator can choose and validate a supported provider where available. That provider may charge you directly.</p><p><a href="/pricing#limits">See machine limits and reset times</a></p></section>
 <section id="task"><h2>5. Start a small task</h2><p>Try a regression test for behavior your project already supports. Adapt this request to a real file and test suite.</p>
 <blockquote>Add a regression test for empty input to the parser’s existing test suite. Keep the current behavior and run the suite. Show me which test ran.</blockquote>
 <p>Review what the estimate covers, then choose <strong>Start task</strong>. Read the plan when asked. Approve it, request changes or answer outstanding questions. Return to the same task to check progress or use Stop if needed.</p></section>
 <section id="proof"><h2>6. Read the evidence</h2><p>Open <strong>Proof</strong>, expand the checks and compare the candidate with the change you’re reviewing. A failed assertion shows what broke. A check that couldn’t run leaves the behavior unverified. Resolve the blocker before retrying.</p>
 <p>Earlier results can belong to a previous revision. Check the latest diff and GitHub CI separately before merging. If evidence is missing, refresh the task and confirm you still have access.</p></section>
 <section id="disconnect"><h2>Remove repository access</h2><p>Open <a href="https://github.com/settings/installations">GitHub App settings</a>, configure the installation and remove the repository or uninstall the App. Ask an organization owner if needed. Check for other projects using that installation first.</p>
 <p>Revoking access doesn’t erase existing work. For deletion and data handling questions, contact the workspace administrator or use private support. Confirm your organization permits sharing the selected repository with Rovara and the configured AI provider before connecting.</p></section></article></div>
 ${p.email === undefined ? "" : ` <section class="help" id="support"><h2>Get help</h2><p>${contact(p, p.email)} Share only the stage and time to start. Leave out code, repository names, URLs, screenshots, logs, keys and personal details.</p>
 <p><label>Stage <select id="stage">${["Sign-in","Workspace","GitHub","Setup","AI spending","Task","Proof","Privacy"].map(item=>`<option>${item}</option>`).join("")}</select></label></p>
 <button id="preview" type="button">Preview support details</button><output id="summary"></output><button id="copy" type="button" hidden>Copy details</button><output id="copied"></output><p>Nothing is sent automatically.</p></section>`}`;
}

export function publicPage(path: string, env: AppEnvironment, nonce: string, p: PublicPolicy): AppResponse | undefined {
 const page = path === "/" ? "home" : path === "/pricing" ? "pricing" : path === "/docs/quickstart" ? "quickstart" : undefined;
 if (page === undefined) return undefined;
 const link = (url: string, title: string) => `<a href="${url}"${path === url ? ' aria-current="page"' : ""}>${title}</a>`;
 const title = page === "home" ? "GitHub tasks and checks" : page === "pricing" ? "Pricing" : "Quickstart";
 const metrics = p.analytics ? `<details id="measurement"><summary>Optional usage measurement</summary><p>Help us understand where setup stalls. If you agree, a first-party cookie links your visits, sign-ins, task stages and viewed check outcomes for up to 30 days. Events use coded identifiers and exclude code, task text and repository names. You can turn this off here at any time.</p><output id="metrics"></output><button data-choice="allow">Allow measurement</button><button data-choice="deny">Turn off</button></details>` : "";
 const headers = appHeaders(env, nonce);
 headers["content-security-policy"] = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types 'none'`;
 return { statusCode: 200, headers: { ...headers, "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" }, body: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Rovara</title><style nonce="${nonce}">${style}</style></head>
<body data-page="${page}"><a href="#main" class="skip">Skip to content</a>
<header><a class="brand" href="/">${logo}Rovara</a><nav aria-label="Main">${link("/docs/quickstart","Quickstart")}${link("/pricing","Pricing")}${helpLink(p)}<a href="/app/sign-in">Sign in</a></nav></header>
<main id="main">${page === "home" ? home(p) : page === "pricing" ? pricing(p) : quickstart(p)}</main>
<footer><a class="brand" href="/">${logo}Rovara</a><nav aria-label="More"><a href="/app">Open app</a><a href="/docs/quickstart#disconnect">Access &amp; privacy</a>${helpLink(p)}</nav>${metrics}</footer><script nonce="${nonce}">${script}</script></body></html>` };
}
