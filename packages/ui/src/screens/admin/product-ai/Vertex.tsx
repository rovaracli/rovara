import { useState } from "react";
import { VERTEX_FORM, type ProductAiRead } from "../../../api/admin-product-ai.js";
import { Button } from "../../../design/Button.js";
import { TextField } from "../../../design/TextField.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { VertexGuide } from "./VertexGuide.js";
import { VERTEX_GUIDE_WORDS, type VertexPurpose, type VertexRefusalReason } from "./vertex-guide.js";
import { AdminSection } from "../parts.js";
import { when } from "./when.js";
import type { ProductAiSend } from "./ProductAiScreen.js";

type Send = ProductAiSend;
/** Vertex AI: the customer's workload identity pool trusts Rovara's AWS role for this company; the model gateway tests it (a token for this
 * company, and another company refused) before Cloud saves it. There is no secret to type. */
/** `removable` false: the caller draws Remove itself (G2's key rows); the connect form and its refusal guide are the same. */
export function Vertex({ settings, busy, send, path, refusal, removable = true, purpose = "project" }: { settings: Pick<ProductAiRead, "vertex" | "vertexSetup" | "vertexRemovedUntil">; busy: boolean; send: Send; path: string; refusal?: VertexRefusalReason | undefined; removable?: boolean; /** Whose Vertex AI this is: the words around the guide and what not being connected costs. */ purpose?: VertexPurpose }) {
 const v = settings.vertex;
 const [projectId, setProjectId] = useState(v.projectId ?? ""), [location, setLocation] = useState(v.location ?? "us-central1"), [audience, setAudience] = useState(""), [account, setAccount] = useState(v.serviceAccount ?? "");
 const okProject = VERTEX_FORM.projectId.test(projectId), okLocation = VERTEX_FORM.location.test(location), okAudience = VERTEX_FORM.audience.test(audience), okAccount = account === "" || VERTEX_FORM.serviceAccount.test(account);
 return <AdminSection title="Vertex AI" note={v.connected ? "Connected" : "Not connected"}>
  {v.connected ? <p>Connected to <code><VisibleText text={v.projectId ?? ""} /></code> in <code><VisibleText text={v.location ?? ""} /></code>{v.serviceAccount === undefined ? "" : <> as <code><VisibleText text={v.serviceAccount} /></code></>}{v.updatedAt === undefined ? "" : `, last changed ${when(v.updatedAt)}`}.{v.refusedAt === undefined ? "" : ` Google refused it at ${when(v.refusedAt)}: test it again.`}</p>
   : <p>Not connected. {VERTEX_GUIDE_WORDS[purpose].notConnected}{settings.vertexRemovedUntil === undefined ? "" : ` The last setup was removed; it can be recovered until ${when(settings.vertexRemovedUntil)}.`}</p>}
  <VertexGuide projectId={projectId} setup={settings.vertexSetup} usesServiceAccount={account !== ""} refusal={refusal} purpose={purpose} />
  <form onSubmit={event => { event.preventDefault(); if (okProject && okLocation && okAudience && okAccount) void send("PUT", `${path}/vertex`, { projectId, location, audience, serviceAccount: account === "" ? null : account }, "Vertex AI tested and saved."); }}>
   <TextField label="Google Cloud project ID" value={projectId} spellCheck={false} onChange={event => { setProjectId(event.target.value.trim()); }} {...(projectId === "" || okProject ? {} : { error: "6 to 30 lowercase letters, digits or hyphens, starting with a letter." })} />
   <TextField label="Location" value={location} spellCheck={false} hint="A region such as us-central1, or global." onChange={event => { setLocation(event.target.value.trim()); }} {...(okLocation ? {} : { error: "A Vertex AI region, or global." })} />
   <TextField label="Workload identity provider" value={audience} spellCheck={false} hint="Its full name: //iam.googleapis.com/projects/<number>/locations/global/workloadIdentityPools/<pool>/providers/<provider>" onChange={event => { setAudience(event.target.value.trim()); }} {...(audience === "" || okAudience ? {} : { error: "The provider's full resource name, starting //iam.googleapis.com/projects/." })} />
   <TextField label="Service account (optional)" value={account} spellCheck={false} hint="Enter the one step 2 creates: step 2 grants the Vertex AI User role to it, so real calls need it." onChange={event => { setAccount(event.target.value.trim()); }} {...(okAccount ? {} : { error: "A Google service account address." })} />
   <Button type="submit" variant="primary" busy={busy} disabled={!okProject || !okLocation || !okAudience || !okAccount}>Test and save</Button>
  </form>
  {removable && v.connected && <p><Button busy={busy} onClick={() => { void send("DELETE", `${path}/vertex`, {}, "Vertex AI removed. Tests can't call Vertex AI until it is connected again."); }}>Remove Vertex AI</Button></p>}
 </AdminSection>;
}
