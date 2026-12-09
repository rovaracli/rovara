import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Group, Stack, Text } from "@mantine/core";
import { z } from "zod";
import { useAppHost } from "../../host.js";
import { createApiClient } from "../../api/client.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";

const SignInIdentitySchema = z.object({
  name: z.string().max(200).optional(), slackTeamId: z.string().optional(),
  // AUTH-P1 (Code API 1.42): how this sign-in signed in, its verified email, and a Slack sign-in's workspace name. An older Code names none of them.
  method: z.enum(["slack", "github", "oidc"]).optional(), email: z.string().max(320).optional(), workspaceName: z.string().max(100).optional(),
}).passthrough();
export interface SignInIdentity { name: string | undefined; slack: boolean; method: "slack" | "github" | "oidc" | undefined; email: string | undefined; workspaceName: string | undefined }
/** What Cloud knows of this sign-in with no company needed: the person's name, how they signed in, the email on it and (Slack) the workspace. Any failure is "nothing known"; nothing waits on it. */
export function useSignInIdentity(): SignInIdentity {
  const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
  const read = useQuery({ queryKey: ["sign-in-workspace"], queryFn: () => api.get("/v1/app/me/sign-in-workspace", SignInIdentitySchema), retry: false });
  const name = read.data?.name?.trim(), email = read.data?.email?.trim(), workspaceName = read.data?.workspaceName?.trim();
  const method = read.data?.method ?? (read.data?.slackTeamId !== undefined ? "slack" : undefined);
  return {
    name: name === undefined || name === "" ? undefined : name, slack: method === "slack", method,
    email: email === undefined || email === "" ? undefined : email, workspaceName: method === "slack" && workspaceName !== undefined && workspaceName !== "" ? workspaceName : undefined,
  };
}
/** The way a sign-in is named to the person ("oidc" is the install's own sign-in, which is an email sign-in to them). */
export const METHOD_WORDS = { slack: "Slack", github: "GitHub", oidc: "email" } as const;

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
        Signed in{who.name !== undefined ? <> as <strong><VisibleText text={who.name} /></strong>{who.email !== undefined && <> (<VisibleText text={who.email} />)</>}</>
          : who.email !== undefined && <> as <strong><VisibleText text={who.email} /></strong></>}
        {who.method !== undefined && ` with ${METHOD_WORDS[who.method]}`}{who.workspaceName !== undefined && <> in <VisibleText text={who.workspaceName} /></>}
      </Text>
      <Group gap="xs">
        <Button data-testid="identity-switch" onClick={() => { void leave("switch"); }}>Use another sign-in method</Button>
        <Button data-testid="identity-sign-out" onClick={() => { void leave(); }}>Sign out</Button>
      </Group>
      {failed && <Text size="sm" c="red" role="alert" data-testid="identity-sign-out-failed">Couldn't sign out. Try again.</Text>}
    </Stack>
  );
}
