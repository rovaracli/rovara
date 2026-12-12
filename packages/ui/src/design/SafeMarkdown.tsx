import { Children, createContext, createElement, isValidElement, memo, useContext, type ReactNode } from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import { safeAppPath, safeExternalUrl } from "../text/links.js";
import { visibleText } from "./VisibleText.js";
export interface MarkdownComment { start: number; end: number; control: ReactNode }
const EMPTY: readonly MarkdownComment[] = [], Comments = createContext(EMPTY);
type BlockTag = "p" | "h2" | "h3" | "h4" | "h5" | "h6" | "pre" | "ul" | "ol" | "blockquote" | "table";
type BlockProps = ExtraProps & { children?: ReactNode; start?: number | undefined; className?: string | undefined };
function MarkdownBlock({ tag, node, children, start: listStart, className }: { tag: BlockTag; node: ExtraProps["node"]; children?: ReactNode; start?: number | undefined; className?: string | undefined }) {
 const comments = useContext(Comments), start = node?.position?.start.offset, end = node?.position?.end.offset;
 const comment = comments.find(value => value.start === start && value.end === end), content = createElement(tag, { ...(tag === "ol" && listStart !== undefined ? { start: listStart } : {}), ...(className === undefined ? {} : { className }) }, children);
 return comment === undefined ? content : <div className="rv-annotated-block">{content}<div className="rv-annotation">{comment.control}</div></div>;
}
const block = (tag: BlockTag, props: BlockProps) => <MarkdownBlock tag={tag} node={props.node} start={props.start} className={props.className}>{props.children}</MarkdownBlock>;
// Stable renderer identities preserve evidence DOM and focus when presence or comments update.
const components: Components = {
 h1: props => block("h2", props), h2: props => block("h3", props), h3: props => block("h4", props), h4: props => block("h5", props), h5: props => block("h6", props), h6: props => block("h6", props),
 p: props => block("p", props), pre: props => block("pre", props), ul: props => block("ul", props), ol: props => block("ol", props), blockquote: props => block("blockquote", props), table: props => block("table", props),
 img: () => null,
 a: ({ href, children }) => href ? <a href={href} {...(safeAppPath(href) ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{children}</a> : <>{children}</>,
};
/** The text a link's children draw (what a person reads as the link). */
function textOf(node: ReactNode): string {
 if (typeof node === "string" || typeof node === "number") return String(node);
 if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
 return Children.toArray(node).map(textOf).join("");
}
/**
 * `linkMode: "address"` (text an agent wrote, which may be prompt-injected): a link is drawn as its own address and is clickable only when the text shown for it IS that address. A link whose shown text differs
 * draws its address as plain text, never the words it was dressed in; so does a link the app refuses (it is never an anchor). The address is the one in the markdown, byte for byte.
 */
const addressComponents: Components = {
 ...components,
 a: ({ href, children }) => {
  if (!href) return <>{children}</>;
  if (textOf(children) !== href || !(safeAppPath(href) || safeExternalUrl(href) !== undefined)) return <>{visibleText(href)}</>;
  return <a href={href} {...(safeAppPath(href) ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{children}</a>;
 },
};
/** Address mode keeps every address as written; the link component above decides whether it is an anchor. */
const addressUrl = (url: string): string => url;
const defaultUrl = (url: string): string => (safeAppPath(url) ? url : safeExternalUrl(url) ?? "");
function showControls() {
 const visit = (value: unknown): void => {
  if (typeof value !== "object" || value === null) return;
  const node = value as Record<string, unknown>;
  if ((node.type === "text" || node.type === "code" || node.type === "inlineCode") && typeof node.value === "string") node.value = visibleText(node.value);
  if (Array.isArray(node.children)) for (const child of node.children) visit(child);
 };
 return visit;
}
export const SafeMarkdown = memo(function SafeMarkdown({ markdown, comments = EMPTY, linkMode }: { markdown: string; comments?: readonly MarkdownComment[] | undefined; /** `address`: links draw as their own address (see addressComponents). Unset, a link draws the words written for it. */ linkMode?: "address" | undefined }) {
 const address = linkMode === "address";
 return <Comments.Provider value={comments}><div className="rv-markdown"><Markdown remarkPlugins={[remarkGfm, showControls]} skipHtml urlTransform={address ? addressUrl : defaultUrl} components={address ? addressComponents : components}>{markdown}</Markdown></div></Comments.Provider>;
});
