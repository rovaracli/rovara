import { VisibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import type { ReadTask } from "./workspace-types.js";
import { artifactUrl } from "./artifact-url.js";

type Evidence = NonNullable<ReadTask["evidence"]>;
export type BrowserEvidence = Evidence["browser"];
export type ArtifactPicture = BrowserEvidence[number]["strip"]["before"][number];

/** An artifact's route as a link of this origin, or nothing: only a Rovara route that stays on this origin is ever followed. Shared by the Evidence tab and the session page's Proof panel. */
export function useArtifactUrl() {
 const host = useAppHost();
 return (link: ArtifactPicture): string | undefined => link.state === "available" && typeof link.href === "string" ? artifactUrl(link.href, host.origin) : undefined;
}

/**
 * The before and after pictures of the changed pages, one row per page path with the two sides next to each other. Only pictures whose link is available are drawn; a page with none, or a task with no browser
 * evidence, draws nothing (no heading either).
 */
export function BrowserPictures({ browser }: { browser: BrowserEvidence | undefined }) {
 const url = useArtifactUrl();
 const pages = (browser ?? []).map(entry => ({ path: entry.scenarioId, before: entry.strip.before.flatMap(link => url(link) ?? []), after: entry.strip.after.flatMap(link => url(link) ?? []) })).filter(page => page.before.length + page.after.length > 0);
 if (pages.length === 0) return null;
 return <section aria-label="Screenshots of the changed pages" className="rv-proof-pictures">
  <h3>Screenshots of the changed pages</h3>
  {pages.map(page => <figure key={page.path} className="rv-proof-picture-pair" aria-label={"Screenshots of " + page.path}>
   <figcaption><VisibleText text={page.path} /></figcaption>
   <div className="rv-proof-picture-sides">
    {(["before", "after"] as const).map(side => <div key={side} data-side={side}>
     <span>{side === "before" ? "Before" : "After"}</span>
     {page[side].map((src, index) => <a key={index} href={src} target="_blank" rel="noreferrer"><img src={src} alt={(side === "before" ? "Before: " : "After: ") + page.path} loading="lazy" /></a>)}
    </div>)}
   </div>
  </figure>)}
 </section>;
}
