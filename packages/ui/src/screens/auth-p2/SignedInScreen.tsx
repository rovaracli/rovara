// The window #26 opens (shell/SessionEnded.tsx) comes back here after the sign-in. It tells the page that opened it (the same browser, the same address: a BroadcastChannel is never
// heard by another site) and closes itself. A tab that was not opened that way just says so and offers to carry on.
import { useEffect, useState } from "react";
import { Group, Stack, Text, Title } from "@mantine/core";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { AuthStage } from "../signed-out/AuthStage.js";

export const SIGNED_IN_CHANNEL = "rovara-signed-in";
export const SIGNED_IN_MESSAGE = "signed-in";

export function SignedInScreen() {
  const host = useAppHost(), [stayed, setStayed] = useState(false);
  useEffect(() => {
    try { const channel = new BroadcastChannel(SIGNED_IN_CHANNEL); channel.postMessage(SIGNED_IN_MESSAGE); channel.close(); } catch { /* no channel: the page that opened this window sees it closed */ }
    try { window.close(); } catch { /* closing is a courtesy */ }
    const timer = setTimeout(() => { setStayed(true); }, 400);
    return () => { clearTimeout(timer); };
  }, []);
  return <AuthStage testId="signed-in" eyebrow="Rovara">
    <Stack gap="md">
      <Title order={1} size="h2" tabIndex={-1}>You're signed in</Title>
      <Text data-testid="signed-in-message">{stayed ? "You can close this window and go back to what you were doing." : "Taking you back…"}</Text>
      {stayed && <Group><Button variant="primary" data-testid="signed-in-continue" onClick={() => { host.navigate("/app"); }}>Open Rovara here</Button></Group>}
    </Stack>
  </AuthStage>;
}
