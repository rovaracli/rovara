import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Group, Stack, Text } from "@mantine/core";
import { z } from "zod";
import { useAppHost } from "../../host.js";
import { createApiClient } from "../../api/client.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";

const SignInIdentitySchema = z.object({ name: z.string().max(200).optional(), slackTeamId: z.string().optional() }).passthrough();
/** What Cloud knows of this sign-in with no company needed: the person's name and whether it was a Slack sign-in. Any failure is "nothing known"; nothing waits on it. */
export function useSignInIdentity(): { name: string | undefined; slack: boolean } {
  const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
  const read = useQuery({ queryKey: ["sign-in-workspace"], queryFn: () => api.get("/v1/app/me/sign-in-workspace", SignInIdentitySchema), retry: false });
  const name = read.data?.name?.trim();
  return { name: name === undefined || name === "" ? undefined : name, slack: read.data?.slackTeamId !== undefined };
}

/**
 * Who is signed in, and the way out, at the foot of every standalone page a signed-in person can reach (no company yet, create company, a Slack link with no company).
 * The two buttons are always there: the strip never waits for, or depends on, a read. If the name can't be read it says only "Signed in".
 * "Use another sign-in method" signs out and opens the sign-in page, ready to choose again.
 */
export function IdentityStrip({ testId = "identity-strip" }: { testId?: string }) {
  const host = useAppHost(), who = useSignInIdentity(), [failed, setFailed] = useState(false);
  const leave = async (next?: "switch") => { setFailed(false); try { await host.signOut(next === undefined ? undefined : { next }); } catch { setFailed(true); } };
  return (
    <Stack gap="xs" data-testid={testId}>
      <Text size="sm" data-testid="identity-who" style={{ overflowWrap: "anywhere" }}>
        Signed in{who.name !== undefined && <> as <strong><VisibleText text={who.name} /></strong></>}{who.slack && " with Slack"}
      </Text>
      <Group gap="xs">
        <Button data-testid="identity-switch" onClick={() => { void leave("switch"); }}>Use another sign-in method</Button>
        <Button data-testid="identity-sign-out" onClick={() => { void leave(); }}>Sign out</Button>
      </Group>
      {failed && <Text size="sm" c="red" role="alert" data-testid="identity-sign-out-failed">Couldn't sign out. Try again.</Text>}
    </Stack>
  );
}
