import { useAreaRead, useReadContext } from "./ReadEntry.js";
import { ReadState } from "./ReadState.js";
import { Block, Chip, Held, whenAt } from "./parts.js";
import { VisibleText } from "../../design/VisibleText.js";
const note = (text: string | undefined) => text ?? "No note was written for this version.";
/** History: every served version of the rules, newest first, one row each. */
export function RuleHistoryView({ agentId }: { agentId: string }) {
 const { api } = useReadContext(), read = useAreaRead(["history", agentId], () => api.history(agentId));
 return <ReadState read={read} scope="page" refName="PROJECT-HISTORY">{data => {
  const versions = [...data.versions].sort((a, b) => b.version - a.version);
  return <Block id="g4-history" title={`${versions.length} ${versions.length === 1 ? "version" : "versions"}`}>
   {versions.length === 0 ? <Held>No earlier versions yet.</Held> : <ol className="g4-versions" aria-label="Rule versions">{versions.map(version => <li key={version.version}>
    <span className="g4-version-no">v{version.version}</span>
    <div><h3>{note(version.note)}</h3><p className="g4-quiet">{version.publishedBy !== undefined && <><VisibleText text={version.publishedBy} /></>}{version.publishedAt !== undefined && <>{version.publishedBy !== undefined && " · "}<time dateTime={version.publishedAt}>{whenAt(version.publishedAt)}</time></>}</p></div>
    {version.current === true && <Chip tone="ok">Live</Chip>}
   </li>)}</ol>}
   <p className="g4-quiet g4-foot">A task keeps the version it started with. Publishing a new version never changes a running task.</p>
  </Block>;
 }}</ReadState>;
}
