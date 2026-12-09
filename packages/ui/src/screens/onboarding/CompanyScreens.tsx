// DEC 253z onboarding screens: a person Code names no company for ("You're not in a company yet"), creating a company with an operator's
// invite code (DEC 254a), and joining one from an invite link. None needs the app's navigation (the person has no company yet).
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Text } from "@mantine/core";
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
import { useSignInIdentity } from "../signed-out/IdentityStrip.js";
import { FoundForYou } from "../auth-p2/FoundForYou.js";
import { REQUEST_ACCESS_HREF } from "./request-access.js";
import "./onboarding.css";

/** SLACK-LINK-L1: what to do when this Slack sign-in is not the account you already use. Connecting Slack is on the Account page of a signed-in member (Account, Sign-in methods, Connect Slack). */
export const NO_COMPANY_GITHUB_WORDS = "Already use Rovara with GitHub? Sign in with GitHub, then go to Account → Sign-in methods → Connect Slack.";
/** A Slack sign-in no company is linked to: said plainly, so the person signs out and back in the usual way instead of making a second company. */
export const NO_COMPANY_SLACK_WORDS = "This Slack sign-in isn't linked to a company. Sign in the way you usually do, or link it under Account.";
export const JOIN_UNUSABLE = "This invite can't be used. Ask your company admin for a new one.";
const CreatedSchema = z.object({ companyId: z.string().regex(/^org_[0-9a-z]{20}$/u), signInAgain: z.literal(true) }).strict();

const Message = (props: Omit<ComponentProps<"p">, "className">) => <p className="rv-auth-message" {...props} />;
const Notice = ({ tone, ...rest }: { tone: "info" | "warn" | "danger" } & Omit<ComponentProps<"p">, "className">) => <p className="rv-auth-notice" data-tone={tone} {...rest} />;
const AuthActions = ({ children }: { children: ReactNode }) => <div className="rv-auth-actions">{children}</div>;

/** Whether Code offers Sign in with GitHub (its own sign-in configuration, read through the host). Unknown or off: false, and the page keeps only its words. */
function useGithubOffered(): boolean {
  const host = useAppHost(), [offered, setOffered] = useState(false);
  useEffect(() => {
    let live = true;
    void (async () => { try { const read = await host.signInOffer?.(); if (live) setOffered(read?.github === true); } catch { /* No button. */ } })();
    return () => { live = false; };
  }, [host]);
  return offered;
}

/**
 * The page for a signed-in person Code names no company for. Order: an invite (the way most people belong somewhere), then "I already use Rovara another way" (with a real button), and
 * Create a company last and quiet, with a plain line about duplicates. The identity strip (Use another sign-in method, Sign out) is always there.
 */
export function NoCompanyScreen() {
  const host = useAppHost(), who = useSignInIdentity(), github = useGithubOffered(), [outFailed, setOutFailed] = useState(false);
  const first = who.name?.split(/\s+/u)[0];
  const startGithub = async () => { setOutFailed(false); try { await host.signOut({ next: "github" }); } catch { setOutFailed(true); } };
  return (
    <AuthStage testId="no-company" eyebrow="Rovara" identity>
      <PageHeader title={first === undefined ? "Let's find your team" : `Welcome, ${first}. Let's find your team.`} description={who.slack ? NO_COMPANY_SLACK_WORDS : "You're not in a company yet. Rovara works inside a company: its people, projects and rules."} focusOnMount />
      <FoundForYou />
      <Message data-testid="no-company-invite">Have an invite? Open the link you were sent.</Message>
      {/* SLACK-LINK-L1: the common reason for landing here is a Slack sign-in by someone who already has a Rovara account that signs in with GitHub (a sign-in is matched by its exact identity, never by email). */}
      <Message data-testid="no-company-github">{NO_COMPANY_GITHUB_WORDS}</Message>
      {github && <AuthActions><Button variant="primary" data-testid="no-company-github-instead" onClick={() => { void startGithub(); }}>Sign in with GitHub instead</Button></AuthActions>}
      {outFailed && <Text size="sm" role="alert" data-testid="no-company-sign-out-failed">Couldn't sign out. Try again.</Text>}
      <Message data-testid="no-company-duplicate">Is your team already on Rovara? Ask them for an invite. Creating a company here starts a new, separate one.</Message>
      <AuthActions>
        <Button data-testid="no-company-create" onClick={() => host.navigate("/app/create-company")}>Create your company</Button>
      </AuthActions>
    </AuthStage>
  );
}

/**
 * A Slack link opened by a signed-in person who is in no company (G1205-241: they had signed in through a separate identity, so Rovara knows no company for them). Said on the link's own page, in place:
 * who can invite them, and that they can sign out and sign in the way they usually do. It offers no sign-in of its own (never "Sign in with Slack": that makes or uses a different identity) and no "Create your company".
 */
export const SLACK_LINK_NO_COMPANY_WORDS = "You're not in a company yet, so this Slack account can't be linked. Ask a company owner or admin to invite you, then open the link again. If you already have a Rovara account, sign out and sign in the way you usually do.";
export function SlackLinkNoCompanyScreen() {
  return (
    <AuthStage testId="slack-link-no-company" eyebrow="Rovara" identity>
      <PageHeader title="You're not in a company yet" description={SLACK_LINK_NO_COMPANY_WORDS} focusOnMount />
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
    <AuthStage testId="create-company" eyebrow="Rovara" identity>
      <PageHeader title="Create your company" description="Rovara is in private beta. Name your company and enter the access code the Rovara team gave you." focusOnMount />
      <form onSubmit={event => { event.preventDefault(); void create(); }}>
        <TextField label="Company name" data-testid="create-company-name" value={name} maxLength={80} autoComplete="organization" onChange={event => setName(event.target.value)} />
        <TextField label="Access code" data-testid="create-company-code" value={code} maxLength={128} autoComplete="off" spellCheck={false} onChange={event => setCode(event.target.value)} />
        <AuthActions>
          <Button type="submit" variant="primary" data-testid="create-company-submit" busy={busy} disabled={!name.trim() || !code.trim()}>Create</Button>
          <Button data-testid="create-company-back" onClick={() => host.navigate("/app/no-company")}>Back</Button>
        </AuthActions>
      </form>
      {error !== undefined && <Notice tone="danger" role="alert" data-testid="create-company-error"><VisibleText text={error} /></Notice>}
      <Message data-testid="create-company-request">No code? <a href={REQUEST_ACCESS_HREF} data-testid="create-company-request-access">Request access</a>. Is your team already on Rovara? Ask them for an invite instead.</Message>
    </AuthStage>
  );
}

/**
 * A join that can't go on (S6): what happened in true words, and what to do next. A person here has no sign-in (a refused join makes none), so there is no identity strip; the way on is the
 * sign-in page. The invite's one-time ticket is spent, so "try again" always starts from the invite link.
 */
function JoinProblem({ title, tone, words, children }: { title: string; tone: "danger" | "warn"; words: string; children?: ReactNode }) {
  const host = useAppHost();
  return (
    <AuthStage testId="join" eyebrow="Rovara">
      <PageHeader title={title} focusOnMount />
      <Notice tone={tone} data-testid="join-problem">{words}</Notice>
      {children}
      <AuthActions><Button variant="primary" data-testid="join-sign-in-other" onClick={() => host.navigate("/app/sign-in")}>Back to sign in</Button></AuthActions>
    </AuthStage>
  );
}

type JoinState = { kind: "loading" } | { kind: "ready"; company: string } | { kind: "unusable" } | { kind: "elsewhere" } | { kind: "email-refused"; reason: "mismatch" | "unverified" };
export const JOIN_ELSEWHERE_WORDS = "You're already in another company. For now a person can be in one company, so this invite can't add you to a second one. Sign in to open the company you're in.";
export const JOIN_UNUSABLE_DETAIL = "It may have been used already, have expired or have been cancelled.";
export function JoinScreen() {
  const host = useAppHost(), [params] = useSearchParams(), [state, setState] = useState<JoinState>(() => {
    const emailErrors = params.getAll("email");
    const emailError = emailErrors.length === 1 && (emailErrors[0] === "mismatch" || emailErrors[0] === "unverified") ? emailErrors[0] : undefined;
    if (emailError !== undefined) return { kind: "email-refused", reason: emailError };
    const problems = params.getAll("problem");
    if (problems.length === 1 && problems[0] === "elsewhere") return { kind: "elsewhere" };
    return params.get("unusable") === "1" || host.lookUpInvite === undefined ? { kind: "unusable" } : { kind: "loading" };
  });
  useEffect(() => {
    if (state.kind !== "loading" || host.lookUpInvite === undefined) return;
    let live = true;
    host.lookUpInvite().then(found => { if (live) setState(found === undefined ? { kind: "unusable" } : { kind: "ready", company: found.companyName }); }, () => { if (live) setState({ kind: "unusable" }); });
    return () => { live = false; };
  }, [host, state.kind]);
  if (state.kind === "loading") return <AuthStage eyebrow="Rovara"><Skeleton label="Opening your invite" /></AuthStage>;
  if (state.kind === "unusable") return <JoinProblem title="This invite can't be used" tone="danger" words={`${JOIN_UNUSABLE} ${JOIN_UNUSABLE_DETAIL}`} />;
  if (state.kind === "elsewhere") return <JoinProblem title="You're already in a company" tone="warn" words={JOIN_ELSEWHERE_WORDS} />;
  if (state.kind === "email-refused") return state.reason === "mismatch"
    ? <JoinProblem title="This invite is for another email" tone="warn" words="The account you signed in with has a different email from the one this invite was sent to. Open the invite link again and sign in with the account that has the invited email, or ask your admin to invite the email you use.">
      <Message>Slack and GitHub may need you to choose the account that carries that email.</Message>
    </JoinProblem>
    : <JoinProblem title="This sign-in has no verified email" tone="warn" words="The account you signed in with has no verified email, so Rovara can't match it to this invite. Open the invite link again and sign in with an account whose email is verified.">
      <Message>On GitHub, <a href="https://github.com/settings/emails" target="_blank" rel="noopener noreferrer" data-testid="join-github-emails">check your email settings</a> and verify the invited address.</Message>
    </JoinProblem>;
  return <AuthStage testId="join" eyebrow="Rovara" footer={<p>Sign in with the email address your admin invited.</p>}><PageHeader title={`Join ${state.company} on Rovara`} focusOnMount /><div className="rv-auth-actions"><Button variant="primary" data-testid="join-sign-in" onClick={() => host.signIn("/app", { join: true })}>Sign in to join</Button></div></AuthStage>;
}
