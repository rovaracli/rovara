// A repository that waits for a package token (PACKAGE-KEY-WIRING, owner 2026-11-30): Code's words, the SAME token form as Admin, Connections, Private packages (embedded for a company owner or admin; a member is told to ask
// one), "Try again" once the token is saved, and "Skip for now" (setup is finished for the rest; the repository is read and edited, never tested). Nothing here stores a token: the form does, through Code's one route.
import { useState } from "react";
import { Alert, Button, Group, Stack, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import type { AppNavReaderSchema } from "@agentx/contracts/web";
import { VisibleText } from "../../../design/VisibleText.js";
import { PackageTokenInline } from "../../admin/connections/PrivatePackages.js";
import { RUN } from "./environment-text.js";

export function PackageTokenAsk({ repo, why, canTryAgain, onTryAgain }: { repo: string; why: string; canTryAgain: boolean; onTryAgain: () => void }) {
 const me = useQuery<ReturnType<typeof AppNavReaderSchema.parse>, Error, { developerId: string; orgRole: string } | undefined>({ queryKey: ["nav"], enabled: false, select: nav => nav.me }).data;
 const admin = me?.orgRole === "owner" || me?.orgRole === "admin";
 const [step, setStep] = useState<"ask" | "saved" | "skipped">("ask");
 if (step === "skipped") return <Alert color="gray" data-testid={`run-ask-skipped-${repo}`}><Stack gap="xs"><Text size="sm">{RUN.skippedToken}</Text><Group><Button size="xs" variant="default" onClick={() => { setStep("ask"); }}>{RUN.addPackageToken}</Button></Group></Stack></Alert>;
 return <Alert color="yellow" data-testid="run-ask"><Stack gap="xs">
  <Text size="sm"><VisibleText text={why} /></Text>
  {step === "saved"
   ? <Group><Text size="sm" role="status">{RUN.tokenSavedTryAgain}</Text>{canTryAgain && <Button size="xs" onClick={onTryAgain} data-testid={`run-ask-try-again-${repo}`}>{RUN.tryAgain}</Button>}</Group>
   : admin && me !== undefined ? <PackageTokenInline developerId={me.developerId} role={me.orgRole} onSaved={() => { setStep("saved"); }} /> : <Text size="sm" c="dimmed" data-testid="run-ask-admin">{RUN.askAdminForToken}</Text>}
  {step === "ask" && <Group><Button size="xs" variant="default" onClick={() => { setStep("skipped"); }} data-testid={`run-ask-skip-${repo}`}>{RUN.skipToken}</Button></Group>}
 </Stack></Alert>;
}
