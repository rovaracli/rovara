import { AuthStage } from "../signed-out/AuthStage.js";
import { SignInChoices } from "../signed-out/SignInChoices.js";
import { PageHeader } from "../../design/PageHeader.js";
import { useEnvironment } from "../../environment.js";
import "./onboarding.css";

export function SignupScreen() {
  const { publicEntry, publicHelp } = useEnvironment();
  return (
    <AuthStage
      eyebrow="Rovara"
      footer={(
        <>
          <p>{publicEntry ? "Trial eligibility is checked when you connect GitHub." : "A free trial starts when you connect GitHub."}</p>
          {publicEntry && <p><a href="/docs/quickstart">Quickstart</a> · <a href="/pricing">Pricing</a>{publicHelp && <> · <a href="/docs/quickstart#support">Get help</a></>}</p>}
          <p>Have an invite? Open the link you were sent.</p>
        </>
      )}
    >
      <PageHeader title="Start with Rovara" description={publicEntry ? "Sign in with GitHub first. You’ll choose which repository Rovara can access in the next step." : "Turn a useful way of working into something your team can use together."} focusOnMount />
      <SignInChoices signup returnPath="/app" label="Sign up or sign in" />
    </AuthStage>
  );
}
