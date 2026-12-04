// "AI your app uses (for testing)": the five refusals, each with its own plain message (AI-SETTINGS-BUILD-1202). Cloud answers a fixed machine word beside its sentence
// (`error.reason`); this page turns each into: what happened, numbered steps, who can fix it, "Nothing was saved", and one button for the next step.
import { Alert, Anchor, Button, Group, List, Stack, Text } from "@mantine/core";
import type { ProviderId } from "./providers.js";
import { providerName } from "./providers.js";

/** The five reasons the page tells apart: the words Cloud's `reason` carries, mapped to the store's own codes. */
export type RefusalCode = "refused" | "too_open" | "aws_refused" | "aws_too_open" | "role_in_use";
const FROM_REASON: Readonly<Record<string, RefusalCode>> = { key_refused: "refused", vertex_too_open: "too_open", aws_refused: "aws_refused", aws_too_open: "aws_too_open", role_in_use: "role_in_use" };
/** The refusal code a Cloud `reason` word names, or undefined when it is not one of the five. */
export const refusalCodeOf = (reason: string | undefined): RefusalCode | undefined => (reason === undefined ? undefined : FROM_REASON[reason]);

interface Words { title: (provider: string) => string; happened: (provider: string) => string; steps: readonly string[]; who: string; next: string; tone: "red" | "yellow" }
export const REFUSAL_WORDS: Readonly<Record<RefusalCode, Words>> = {
  refused: {
    title: provider => `${provider} did not accept this key`,
    happened: provider => `Rovara tested the key with ${provider} and ${provider} said no.`,
    steps: ["Check you copied the whole key, with no spaces before or after.", "Check the key is still active in the provider's console and belongs to the right workspace.", "Make a new key there if in doubt, then paste it again."],
    who: "Anyone who can edit this project's AI.", next: "Paste the key again", tone: "red",
  },
  too_open: {
    title: () => "This Google Cloud setup lets other Rovara companies in",
    happened: () => "Google's workload identity provider has no condition naming your company, so Rovara refused to save it.",
    steps: ["Open step 1 of the Vertex AI guide.", "Run the fix command shown under \"The provider already exists without the condition\".", "Press Test and save again."],
    who: "Someone who can edit IAM in your Google Cloud project.", next: "Back to the Vertex AI guide", tone: "red",
  },
  aws_refused: {
    title: () => "AWS did not let Rovara use this role",
    happened: () => "Rovara tried to assume the role you gave and AWS refused.",
    steps: ["Check the role ARN and the Region: both must match what the setup command printed.", "Check the role was made with Rovara's setup command (it sets the trust Rovara needs) and that Bedrock model access is on for the models you listed.", "Press Test and save again. Wait about 30 seconds between tests."],
    who: "Your AWS administrator.", next: "Show the setup command", tone: "red",
  },
  aws_too_open: {
    title: () => "This AWS role would also trust other Rovara companies",
    happened: () => "The role trusts Rovara without your company's own external id and session name, so Rovara refused to save it.",
    steps: ["Make the setup command again from this page. It adds your company's external id and session name.", "Have your AWS administrator run it, so the role is replaced.", "Paste the new role ARN and test again."],
    who: "Your AWS administrator.", next: "Make the setup command again", tone: "red",
  },
  role_in_use: {
    title: () => "This AWS role is already connected to another Rovara company",
    happened: () => "A role can belong to one Rovara company at a time. This one is taken, so it was not saved.",
    steps: ["Make a new role for this company with the setup command. Do not reuse a role from another account or company.", "If both companies are really yours, remove the role from the other company first, then connect it here."],
    who: "Your AWS administrator.", next: "Make the setup command", tone: "yellow",
  },
};

/** A refusal card: shown above the form with focus moved to it. `onNext` takes the person back to the form (the card closes). */
export function RefusalCard({ code, provider, onNext, consoleLink }: { code: RefusalCode; provider: ProviderId; onNext: () => void; consoleLink?: { label: string; href: string } | undefined }) {
  const words = REFUSAL_WORDS[code], name = providerName(provider);
  return <Alert color={words.tone} title={words.title(name)} role="alert" tabIndex={-1} data-testid={`refusal-${code}`} data-autofocus ref={node => { node?.focus({ preventScroll: true }); }}>
    <Stack gap="xs">
      <Text size="sm">{words.happened(name)}</Text>
      <Text size="sm" fw={600}>What to do</Text>
      <List type="ordered" size="sm" spacing={4}>{words.steps.map(step => <List.Item key={step}>{step}</List.Item>)}</List>
      <Text size="sm">Who can fix: {words.who}</Text>
      <Text size="sm" fw={600}>Nothing was saved.</Text>
      <Group gap="sm">
        <Button size="sm" onClick={onNext}>{words.next}</Button>
        {code === "refused" && consoleLink !== undefined && <Anchor size="sm" href={consoleLink.href} target="_blank" rel="noopener noreferrer">{consoleLink.label}</Anchor>}
      </Group>
      <Text size="xs" c="dimmed">code: {code}</Text>
    </Stack>
  </Alert>;
}
