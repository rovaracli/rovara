import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { createApiClient } from "../../api/client.js";
import { Button } from "../../design/Button.js";
import { useEnvironment } from "../../environment.js";
import { useAppHost } from "../../host.js";
import { RepositoryPicker } from "./steps/RepositoryPicker.js";
import { useGithubConnect } from "./steps/ConnectGithubStep.js";

const funding = z.object({ state: z.enum(["disconnected", "byok", "pending", "granted", "used", "capacity", "paused"]), ownKey: z.boolean() });
export function PublicRepository({ onCreated }: { onCreated: (name: string) => void }) {
  const api = createApiClient(useAppHost()), connect = useGithubConnect(), { publicEntry, publicHelp } = useEnvironment();
  const decision = useQuery({ queryKey: ["github", "public-funding"], queryFn: () => api.get("/v1/app/companies/funding", funding), retry: false });
  if (decision.isPending) return <p role="status">Checking workspace access…</p>;
  const state = decision.data?.state, own = decision.data?.ownKey;
  const allowed = !decision.isError && (state === "granted" || ((state === "used" || state === "byok") && own));
  return <section aria-labelledby="solo-repo">
    <h2 id="solo-repo">Choose one repository</h2>
    {allowed ? <>
      <p>{own ? "Your selected AI provider may charge you." : "Your workspace has a one-time $50 AI allowance."} <a href="/app/admin/ai-spending">Check spending</a></p>
      <p>Creating the project starts setup. Rovara may run install and test commands and use AI. Setup counts toward your 60 daily machine-minutes. Automatic wiki updates are off.</p>
      <RepositoryPicker onCreated={onCreated} solo />
    </> : <>
      <p role="status">{decision.isError ? "We couldn't verify your workspace funding." :
        state === "disconnected" ? "We couldn't verify your selected AI provider. Reconnect it or choose an available source before setup." :
        state === "capacity" ? "The current trial allocation is full. Check again later." :
        state === "paused" ? "New grants are paused. Your connection is saved." :
        state === "byok" ? "This workspace requires your own AI source. Choose and validate a provider before setup." :
        state === "used" ? "This account has already used its trial. Select your own AI source to continue." :
        "Funding isn't confirmed. Authorize the installation with the GitHub account you signed in with."}</p>
      {state === "disconnected" || state === "used" || state === "byok" ? <a href="/app/admin/ai-spending">Connect your own AI</a> :
        <Button busy={connect.busy} onClick={() => void connect.start("authorize")}>Recheck GitHub access</Button>}
      {connect.error && <p role="alert">{connect.error}</p>}
      <Button onClick={() => void decision.refetch()}>Check funding again</Button>
    </>}
    {publicEntry && <p><a href="/docs/quickstart#setup">Setup guide</a>{publicHelp && <> · <a href="/docs/quickstart#support">Get help</a></>}</p>}
  </section>;
}
