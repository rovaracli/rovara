import { Fragment } from "react";
import { Anchor } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import { isGithubUrl } from "../../text/links.js";
import { linkProps } from "./links.js";

/** A GitHub address inside a sentence (a pull request, its page). The sentence's own full stop or comma after it is not part of the address. */
const GITHUB_ADDRESS = /https:\/\/github\.com\/[^\s<>"'`]+/gu;
const TRAILING = /[.,;:!?)\]]+$/u;

/** The parts of a sentence: plain text, and each GitHub address in it as a link target (the rest of the text is never changed, and nothing but a github.com address becomes a link). Exported for the test. */
export function linkedParts(text: string): Array<{ text: string; href?: string }> {
 const parts: Array<{ text: string; href?: string }> = [];
 let last = 0;
 for (const match of text.matchAll(GITHUB_ADDRESS)) {
  const address = match[0].replace(TRAILING, "");
  if (!isGithubUrl(address)) continue;
  if (match.index > last) parts.push({ text: text.slice(last, match.index) });
  parts.push({ text: address, href: address });
  last = match.index + address.length;
 }
 if (last < text.length) parts.push({ text: text.slice(last) });
 return parts;
}

/**
 * Code's sentence with its GitHub address as a link (beta 2026-12-13: a refused Merge ended "Open the pull request: https://github.com/..." as plain text). The link opens in a new tab and never hands over the page; every other character is shown
 * as `VisibleText` shows it.
 */
export function LinkedText({ text }: { text: string }) {
 return <>{linkedParts(text).map((part, index) => <Fragment key={index}>{part.href === undefined ? <VisibleText text={part.text} /> : <Anchor href={part.href} target="_blank" rel="noopener noreferrer" {...linkProps}>{part.text}</Anchor>}</Fragment>)}</>;
}
