// The G5 account pages as mounted on the real /app routes (one lazy chunk, outside the initial bundle). Each page sits in ReadEntry:
// the identity read, its failure block and the shared served-read policy (one Reconnecting line).
import { ReadEntry } from "./ReadEntry.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import type { ComponentProps } from "react";
import { AccountReadScreen } from "./AccountReadScreen.js";
import { GithubAccountReadScreen } from "./GithubAccountReadScreen.js";
import { SlackLinkConfirmPage } from "./SlackLinkConfirmPage.js";
import { PeopleConfirmPage } from "./PeopleConfirmPage.js";
import "./account-setup-read.css";

function AccountEntry(props: ComponentProps<typeof ReadEntry>) {
 return <MantineDesktopArea><ReadEntry {...props} /></MantineDesktopArea>;
}

export function AccountPage() { return <AccountEntry title="Account" code="ACCOUNT-READ-FAILED"><AccountReadScreen /></AccountEntry>; }
export function GithubAccountPage() { return <AccountEntry title="Your GitHub account" code="PERSONAL-GITHUB-READ-FAILED"><GithubAccountReadScreen /></AccountEntry>; }
export function SlackLinkPage() { return <AccountEntry title="Link a Slack account" code="SLACK-LINK-READ-FAILED"><SlackLinkConfirmPage /></AccountEntry>; }
export function PeopleConfirmEntry() { return <AccountEntry title="Review People change" code="PEOPLE-CONFIRM-READ-FAILED"><PeopleConfirmPage /></AccountEntry>; }
