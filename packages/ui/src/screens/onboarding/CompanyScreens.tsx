// DEC 253z onboarding screens: a person Code names no company for ("You're not in a company yet"), creating a company with an operator's
// invite code (DEC 254a), and joining one from an invite link. None needs the app's navigation (the person has no company yet).
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { z } from "zod";
import { useAppHost } from "../../host.js";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { TextField } from "../../design/TextField.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { AuthStage } from "../signed-out/AuthStage.js";
import "./onboarding.css";

/** SLACK-LINK-L1: what to do when this Slack sign-in is not the account you already use. Connecting Slack is on the Account page of a signed-in member (Account, Sign-in methods, Connect Slack). */
export const NO_COMPANY_GITHUB_WORDS = "Already use Rovara with GitHub? Sign in with GitHub, then go to Account → Sign-in methods → Connect Slack.";
/** A Slack sign-in no company is linked to: said plainly, so the person signs out and back in the usual way instead of making a second company. */
export const NO_COMPANY_SLACK_WORDS = "This Slack sign-in isn't linked to a company. Sign in the way you usually do, or link it under Account.";
const SignInWorkspaceSchema = z.object({ slackTeamId: z.string().optional() }).passthrough();
export const JOIN_UNUSABLE = "This invite can't be used. Ask your company admin for a new one.";
const CreatedSchema = z.object({ companyId: z.string().regex(/^org_[0-9a-z]{20}$/u), signInAgain: z.literal(true) }).strict();

const AuthActions = ({ children }: { children: ReactNode }) => <div className="rv-auth-actions">{children}</div>;

export function NoCompanyScreen() {
  const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]), [outFailed, setOutFailed] = useState(false);
  // Which way this person signed in: a Slack workspace id means a Slack sign-in (this read needs no company).
  const signIn = useQuery({ queryKey: ["sign-in-workspace"], queryFn: () => api.get("/v1/app/me/sign-in-workspace", SignInWorkspaceSchema), retry: false });
  const slack = signIn.data?.slackTeamId !== undefined;
  const signOut = async () => { setOutFailed(false); try { await host.signOut(); } catch { setOutFailed(true); } };
  return (
    <AuthStage
      testId="no-company"
      eyebrow="Rovara"
      footer={<p data-testid="no-company-invite">Have an invite? Open the link you were sent.</p>}
    >
      <PageHeader title="You're not in a company yet" description={slack ? NO_COMPANY_SLACK_WORDS : "Rovara works inside a company: its people, projects and rules."} focusOnMount />
      <AuthActions>
        {slack && <Button variant="primary" data-testid="no-company-sign-out" onClick={() => { void signOut(); }}>Sign out</Button>}
        <Button variant={slack ? "secondary" : "primary"} data-testid="no-company-create" onClick={() => host.navigate("/app/create-company")}>Create your company</Button>
      </AuthActions>
      {outFailed && <Text size="sm" role="alert" data-testid="no-company-sign-out-failed">Couldn't sign out. Try again.</Text>}
      {/* SLACK-LINK-L1: the common reason for landing here is a Slack sign-in by someone who already has a Rovara account that signs in with GitHub (a sign-in is matched by its exact identity, never by email). */}
      <p className="rv-auth-message" data-testid="no-company-github">{NO_COMPANY_GITHUB_WORDS}</p>
    </AuthStage>
  );
}

/**
 * A Slack link opened by a signed-in person who is in no company (G1205-241: they had signed in through a separate identity, so Rovara knows no company for them). Said on the link's own page, in place:
 * who can invite them, and that they can sign out and sign in the way they usually do. It offers no sign-in of its own (never "Sign in with Slack": that makes or uses a different identity) and no "Create your company".
 */
export const SLACK_LINK_NO_COMPANY_WORDS = "You're not in a company yet, so this Slack account can't be linked. Ask a company owner or admin to invite you, then open the link again. If you already have a Rovara account, sign out and sign in the way you usually do.";
export function SlackLinkNoCompanyScreen() {
  const host = useAppHost(), [outFailed, setOutFailed] = useState(false);
  const signOut = async () => { setOutFailed(false); try { await host.signOut(); } catch { setOutFailed(true); } };
  return (
    <AuthStage testId="slack-link-no-company" eyebrow="Rovara">
      <PageHeader title="You're not in a company yet" description={SLACK_LINK_NO_COMPANY_WORDS} focusOnMount />
      <AuthActions><Button variant="primary" data-testid="slack-link-no-company-sign-out" onClick={() => { void signOut(); }}>Sign out</Button></AuthActions>
      {outFailed && <Text size="sm" role="alert" data-testid="slack-link-no-company-sign-out-failed">Couldn't sign out. Try again.</Text>}
    </AuthStage>
  );
}

export function CreateCompanyScreen() {
  const host = useAppHost(), [name, setName] = useState(""), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
  async function create() {
    setBusy(true); setError(undefined);
    try {
      const result = await createApiClient(host).send("POST", "/v1/app/companies", { name: name.trim(), inviteCode: code.trim() }, CreatedSchema, { retry: "never" });
      if (result.kind !== "done") throw new ApiError(502, "INVALID_RESPONSE", "Your company couldn't be created right now. Try again in a moment.");
      // The sign-in Cloud holds names no company yet: sign in again, then the first-day flow.
      host.signIn("/app/onboard");
    } catch (failure) { setError(failure instanceof ApiError ? failure.message : "Your company couldn't be created right now. Try again in a moment."); }
    finally { setBusy(false); }
  }
  return (
    <AuthStage testId="create-company" eyebrow="Rovara">
      <PageHeader title="Create your company" description="Name your company and enter the invite code the Rovara team gave you." focusOnMount />
      <form onSubmit={event => { event.preventDefault(); void create(); }}>
        <TextField label="Company name" data-testid="create-company-name" value={name} maxLength={80} autoComplete="organization" onChange={event => setName(event.target.value)} />
        <TextField label="Invite code" data-testid="create-company-code" value={code} maxLength={128} autoComplete="off" spellCheck={false} onChange={event => setCode(event.target.value)} />
        <AuthActions>
          <Button type="submit" variant="primary" data-testid="create-company-submit" busy={busy} disabled={!name.trim() || !code.trim()}>Create</Button>
        </AuthActions>
      </form>
      {error !== undefined && <p className="rv-auth-notice" data-tone="danger" role="alert" data-testid="create-company-error"><VisibleText text={error} /></p>}
    </AuthStage>
  );
}

export function JoinScreen() {
  const host = useAppHost(), [params] = useSearchParams(), [state, setState] = useState<{ kind: "loading" } | { kind: "ready"; company: string } | { kind: "unusable" } | { kind: "email-refused"; reason: "mismatch" | "unverified" }>(() => {
    const emailErrors = params.getAll("email");
    const emailError = emailErrors.length === 1 && (emailErrors[0] === "mismatch" || emailErrors[0] === "unverified") ? emailErrors[0] : undefined;
    return emailError === undefined ? (params.get("unusable") === "1" || host.lookUpInvite === undefined ? { kind: "unusable" } : { kind: "loading" }) : { kind: "email-refused", reason: emailError };
  });
  useEffect(() => {
    if (state.kind !== "loading" || host.lookUpInvite === undefined) return;
    let live = true;
    host.lookUpInvite().then(found => { if (live) setState(found === undefined ? { kind: "unusable" } : { kind: "ready", company: found.companyName }); }, () => { if (live) setState({ kind: "unusable" }); });
    return () => { live = false; };
  }, [host, state.kind]);
  if (state.kind === "loading") return <AuthStage eyebrow="Rovara"><Skeleton label="Opening your invite" /></AuthStage>;
  if (state.kind === "unusable") return <AuthStage testId="join" eyebrow="Rovara"><PageHeader title="This invite can't be used" focusOnMount /><p className="rv-auth-notice" data-tone="danger" data-testid="join-unusable">{JOIN_UNUSABLE}</p></AuthStage>;
  if (state.kind === "email-refused") return <AuthStage testId="join" eyebrow="Rovara"><PageHeader title={state.reason === "mismatch" ? "This invite is for another email" : "This sign-in has no verified email"} focusOnMount /><p className="rv-auth-notice" data-tone="warn" data-testid="join-email-refused">Reopen the original invite link and sign in with the invited email.</p><p className="rv-auth-message">Slack and GitHub may need you to choose the account that carries that email.</p></AuthStage>;
  return <AuthStage testId="join" eyebrow="Rovara" footer={<p>Sign in with the email address your admin invited.</p>}><PageHeader title={`Join ${state.company} on Rovara`} focusOnMount /><div className="rv-auth-actions"><Button variant="primary" data-testid="join-sign-in" onClick={() => host.signIn("/app", { join: true })}>Sign in to join</Button></div></AuthStage>;
}
