// A repository that waits for a package token (PACKAGE-KEY-WIRING, owner 2026-11-30): Code's words, the SAME token form as Admin, Connections, Private packages (embedded for a company owner or admin, for the registries Rovara stores a token for: GitHub Packages and npmjs.com;
// a member is told to ask one, another registry is told Rovara can't store its tokens yet), "Try again" once the token is saved (re-runs ONLY this repository), and "Skip for now" (Code keeps it: a reload shows the same;
// setup is finished for the rest, and the repository is read and edited, never tested). Nothing here stores a token: the form does, through Code's one route.
import { useState } from "react";
import { Alert, Button, Group, Stack, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { isPackageRegistryHost } from "@agentx/contracts/web";
import type { AppNavReaderSchema } from "@agentx/contracts/web";
import { VisibleText } from "../../../design/VisibleText.js";
import { PackageTokenInline } from "../../admin/connections/PrivatePackages.js";
import { RUN } from "./environment-text.js";

export interface AskState {
  repo: string; why: string; host: string | undefined; detail: string | undefined;
  /** The person's choice to go on without the token, as Code kept it. */
  skipped: boolean;
  /** The person may start a run (and so may press Try again or Skip) and no run is going. */
  canAct: boolean;
  /** Try again is being sent (this repository's), is blocked (any press in flight), and the refusal of this repository's press, if any. */
  trying: boolean; busy: boolean; tryError: string | undefined;
  onTryAgain: () => void;
  skipPending: boolean; skipError: string | undefined; onSkip: (skipped: boolean) => void;
}

export function PackageTokenAsk(props: AskState) {
 const { repo, why, host, detail, skipped, canAct, trying, busy, tryError, skipPending, skipError } = props;
 const me = useQuery<ReturnType<typeof AppNavReaderSchema.parse>, Error, { developerId: string; orgRole: string } | undefined>({ queryKey: ["nav"], enabled: false, select: nav => nav.me }).data;
 const admin = me?.orgRole === "owner" || me?.orgRole === "admin";
 const [saved, setSaved] = useState(false), [shown, setShown] = useState(false);
 // The token form is for the one registry Rovara stores a token for. A token that is saved but was not usable here (`unused`) can be replaced too: the fix is the same button.
 const form = isPackageRegistryHost(host);
 if (skipped) return <Alert color="gray" data-testid={`run-ask-skipped-${repo}`}><Stack gap="xs"><Text size="sm">{RUN.skippedToken}</Text>
  {canAct && <Group><Button size="xs" variant="default" loading={skipPending} disabled={busy} onClick={() => { props.onSkip(false); }} data-testid={`run-ask-reopen-${repo}`}>{RUN.addPackageToken}</Button></Group>}
  {skipError !== undefined && <Text size="sm" role="alert" c="red"><VisibleText text={skipError} /></Text>}</Stack></Alert>;
 return <Alert color="yellow" data-testid="run-ask"><Stack gap="xs">
  <Text size="sm"><VisibleText text={why} /></Text>
  {saved
   ? <Group><Text size="sm" role="status">{RUN.tokenSavedTryAgain}</Text>{canAct && <Button size="xs" loading={trying} disabled={busy} onClick={props.onTryAgain} data-testid={`run-ask-try-again-${repo}`}>{trying ? RUN.tryingAgain : RUN.tryAgain}</Button>}</Group>
   : !form ? <Text size="sm" c="dimmed" data-testid="run-ask-other-registry">{RUN.otherRegistryToken}</Text>
   : admin && me !== undefined ? <Stack gap="xs">
     <Group><Button size="xs" aria-expanded={shown} onClick={() => { setShown(!shown); }} data-testid={`run-ask-token-${repo}`}>{shown ? RUN.hideTokenCard : detail === "missing" || detail === undefined ? RUN.addToken : RUN.addOrReplaceToken}</Button></Group>
     {shown && <Stack gap="xs" data-testid="run-ask-token-card"><Text size="sm" fw={600}>{RUN.tokenCardTitle}</Text><PackageTokenInline developerId={me.developerId} role={me.orgRole} onSaved={() => { setSaved(true); }} /></Stack>}
    </Stack>
   : <Text size="sm" c="dimmed" data-testid="run-ask-admin">{RUN.askAdminForToken}</Text>}
  {tryError !== undefined && <Alert color="red" role="alert" data-testid={`run-ask-try-failed-${repo}`}><Text size="sm"><VisibleText text={tryError} /></Text></Alert>}
  {!saved && canAct && <Group><Button size="xs" variant="subtle" loading={skipPending} disabled={busy} onClick={() => { props.onSkip(true); }} data-testid={`run-ask-skip-${repo}`}>{RUN.skipToken}</Button></Group>}
  {skipError !== undefined && <Text size="sm" role="alert" c="red"><VisibleText text={skipError} /></Text>}
 </Stack></Alert>;
}
