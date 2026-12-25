import { useState } from "react";
import { Stack, Title } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { z } from "zod";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { TextField } from "../../design/TextField.js";
import { useEnvironment } from "../../environment.js";
import { useAppHost } from "../../host.js";
import { useSignInIdentity } from "../signed-out/IdentityStrip.js";

const eligibility = z.object({ state: z.enum(["closed", "member", "verify", "capacity", "paused", "eligible"]) });
const created = z.object({ companyId: z.string().regex(/^org_plg1[a-z0-9]{16}$/u), signInAgain: z.literal(true).optional() });
const helpLink = <a href="/docs/quickstart#support">Get help</a>;
/** Asked only while the public signup switch is on: off, the Start page makes no such read and shows nothing of it. */
export function useSoloEligibility() {
  const api = createApiClient(useAppHost()), { publicEntry } = useEnvironment();
  return useQuery({ queryKey: ["solo-eligibility"], queryFn: () => api.get("/v1/app/companies/eligibility", eligibility),
    enabled: publicEntry, retry: false, staleTime: 0, gcTime: 0 });
}

export function SoloWorkspace() {
  const host = useAppHost(), identity = useSignInIdentity(), api = createApiClient(host), { publicEntry, publicHelp } = useEnvironment();
  const help = publicHelp ? helpLink : null;
  const [params] = useSearchParams();
  const [requestId] = useState(() => {
    const prior = params.get("confirm");
    return prior && z.uuidv4().safeParse(prior).success ? prior : crypto.randomUUID();
  });
  const [draft, setDraft] = useState<string>(), [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>(), [verify, setVerify] = useState(false);
  const check = useSoloEligibility();
  const state = check.data?.state;
  if (!publicEntry || state === "closed" || state === "member") return null;
  if (check.isPending) return <p role="status">Checking workspace options…</p>;
  if (check.isError) return <p role="alert">We couldn't check solo access. <Button onClick={() => void check.refetch()}>Check access again</Button>{help && <> · {help}</>}</p>;
  const name = draft ?? (identity.name ? (identity.name.slice(0, 64) + "’s workspace") : "My workspace");
  const confirm = () => host.signIn("/app/start?confirm=" + requestId, { method: "github", chooseAccount: true });

  async function create() {
    if (busy || !name.trim()) return;
    setBusy(true); setProblem(undefined);
    try {
      const result = await api.send("POST", "/v1/app/companies", { mode: "github", name: name.trim(), requestId }, created, { retry: "never" });
      if (result.kind !== "done") throw new Error("pending");
      if (result.value.signInAgain) host.signIn("/app/onboard", { method: "github" });
      else host.navigate("/app/onboard");
    } catch (error) {
      if (error instanceof ApiError && (error.code === "VERIFY_NETWORK" || error.code === "GITHUB_REQUIRED")) setVerify(true);
      if (error instanceof ApiError && error.status < 500 && error.status !== 409) setProblem(error.message);
      else {
        const fresh = await check.refetch();
        if (fresh.data?.state === "member") host.navigate("/app/onboard");
        else setProblem("We couldn't confirm creation. Check your workspace or retry the same request.");
      }
    } finally { setBusy(false); }
  }

  return <Stack component="section" gap="xs" aria-labelledby="solo-title">
    <Title order={2} size="h5" id="solo-title">Create your workspace</Title>
    {state === "paused" || state === "capacity" ? <p role="status">{state === "capacity" ? "New trial places are full. Check again later." : "Self-service is paused."} You can still join a team or use an access code.</p>
      : state === "verify" || verify ? <><p>{params.get("confirm") === requestId
        ? "Solo access is still unavailable. Check that your primary GitHub email is verified and that you have no pending team invitation. If you already created a workspace, sign in again to open it."
        : "Confirm your GitHub sign-in with a verified primary email to continue."}</p><Button onClick={confirm}>Confirm with GitHub</Button></>
      : state === "eligible" && <>
        <p>You can belong to one workspace at a time. If your team invited you, open their link instead.</p>
        <form onSubmit={event => { event.preventDefault(); void create(); }}>
          <TextField label="Workspace name" value={name} maxLength={80} disabled={busy} onChange={e => setDraft(e.target.value)} />
          <p>Connect GitHub next to check your eligibility for a one-time $50 AI allowance. No card required.</p>
          <Button type="submit" variant="primary" busy={busy} disabled={!name.trim() || busy}>Create workspace</Button>
        </form>
      </>}
    {problem && <p role="alert">{problem} <a href="/app">Check workspace</a></p>}
    <p><a href="/app/create-company">Use an access code</a> · <a href="#start-invite-title">Join a team instead</a>{help && <> · {help}</>}</p>
  </Stack>;
}
