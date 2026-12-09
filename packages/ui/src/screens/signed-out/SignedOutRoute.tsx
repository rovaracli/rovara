import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Group, Text } from "@mantine/core";
import { useLocation, useSearchParams } from "react-router";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { AuthStage } from "./AuthStage.js";
import { SignInChoices } from "./SignInChoices.js";

type Tone = "info" | "warn" | "danger";
const Head = ({ children }: { children: ReactNode }) => <div className="rv-auth-card-head">{children}</div>;
const Notice = ({ tone, ...rest }: { tone: Tone } & Omit<ComponentProps<"p">, "className">) => <p className="rv-auth-notice" data-tone={tone} {...rest} />;
/** Every reason the sign-in page can give, in the app's own words. Nothing a provider or Code wrote is ever shown here: the address carries a fixed code and nothing else. */
const REASONS: Readonly<Record<string, { message: string; tone: Tone }>> = {
  ended: { message: "You've signed out.", tone: "info" },
  switch: { message: "Choose how you'd like to sign in.", tone: "info" },
  expired: { message: "Your session ended. Sign in to carry on.", tone: "info" },
  cancelled: { message: "You cancelled sign-in. Try again when you're ready.", tone: "warn" },
  timeout: { message: "That took over 10 minutes. Start again.", tone: "warn" },
  busy: { message: "Rovara is busy for a moment. Try signing in again shortly.", tone: "warn" },
  own_sign_in: { message: "Your company signs in with its own sign-in method. Use that to continue.", tone: "warn" },
  removed: { message: "Your access to your company was ended by an admin. Ask an admin if this is a mistake.", tone: "danger" },
  turned_off: { message: "Your Rovara sign-in was turned off by an administrator. Contact an administrator.", tone: "danger" },
  refused: { message: "Rovara didn't accept that sign-in. Try again, or sign in another way.", tone: "danger" },
  failed: { message: "We couldn't finish signing you in. Try again.", tone: "danger" },
};

/** S10: what a sign-out of Rovara does not do. Slack and GitHub keep their own sign-in in this browser, so the next "Sign in with Slack" (or GitHub) can be the same account without asking. */
export const STILL_SIGNED_IN_WORDS = {
  slack: "You are still signed in to Slack in this browser. To use a different Slack account, choose \"Use a different workspace\" or sign out of Slack first.",
  github: "You are still signed in to GitHub in this browser. To use a different GitHub account, sign out of GitHub first, or choose the account on GitHub's own page.",
} as const;

/** The notice for a reason code. `/app/signed-out` with no reason is a plain sign-out; `/app/sign-in` with none (a first visit) has no notice. */
export function reasonDetails(reason: string | null, onSignedOutPage = true): { message: string; tone: Tone } | undefined {
  if (reason !== null && Object.hasOwn(REASONS, reason)) return REASONS[reason];
  return reason === null && onSignedOutPage ? REASONS["ended"] : undefined;
}

/**
 * The app's own sign-in page, the one place a person picks how to sign in (first visits, an ended session, a refused or cancelled sign-in, a sign-out). The app never sends a
 * person straight to a provider by itself; it comes here with `?reason=` and the page to return to (`return_to`, checked again by the host before it is used).
 */
export function SignedOutRoute() {
  const [params] = useSearchParams(), host = useAppHost(), location = useLocation();
  const notice = reasonDetails(params.get("reason"), !location.pathname.startsWith("/app/sign-in"));
  // "Sign in with GitHub instead" signed this person out and asked for GitHub next. Read once, here; the effect below starts it.
  const [asked] = useState(() => host.pendingSignIn?.());
  const starting = asked === "github";
  // S10: the provider the sign-in that just ended used (read once), to say that provider stays signed in in this browser.
  const [from] = useState(() => host.signedOutFrom?.());
  const returnTo = params.get("return_to") ?? "/app";
  useEffect(() => {
    if (asked === "github") host.signIn(returnTo, { method: "github", chooseAccount: true });
  }, [asked, host, returnTo]);
  return (
    <AuthStage
      testId="signed-out"
      footer={<p>Protected by single sign-on through your team workspace.</p>}
    >
      <Head>
        <h1 tabIndex={-1}>Sign in to Rovara</h1>
        {starting
          ? <Notice tone="info" role="status" data-testid="signed-out-message">Taking you to GitHub…</Notice>
          : notice !== undefined && <Notice tone={notice.tone} data-testid="signed-out-message">{notice.message}</Notice>}
      </Head>
      {(from === "slack" || from === "github") && !starting && <Text size="sm" data-testid="signed-out-still-signed-in">{STILL_SIGNED_IN_WORDS[from]}</Text>}
      <SignInChoices returnPath={returnTo} />
    </AuthStage>
  );
}

/** `/app/sign-out` (also `/logout` and `/signout`): one button. A link from another page can only open this page, never sign anyone out. */
export function SignOutRoute() {
  const host = useAppHost(), [failed, setFailed] = useState(false), [busy, setBusy] = useState(false);
  const signOut = async () => { setFailed(false); setBusy(true); try { await host.signOut(); } catch { setFailed(true); setBusy(false); } };
  return (
    <AuthStage testId="sign-out-confirm" eyebrow="Rovara">
      <Head>
        <h1 tabIndex={-1}>Sign out of Rovara?</h1>
        <Text size="sm">You'll need to sign in again to use Rovara.</Text>
      </Head>
      <Group gap="sm">
        <Button variant="primary" data-testid="sign-out-confirm-button" busy={busy} onClick={() => { void signOut(); }}>Sign out</Button>
        <Button data-testid="sign-out-cancel" onClick={() => { host.navigate("/app"); }}>Stay signed in</Button>
      </Group>
      {failed && <Notice tone="danger" role="alert" data-testid="sign-out-failed">Couldn't sign out. Try again.</Notice>}
    </AuthStage>
  );
}
