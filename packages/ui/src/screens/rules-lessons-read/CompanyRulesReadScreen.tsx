import { Link } from "react-router";
import { useReadContext } from "./ReadEntry.js";
import { Block, Fact, Row, Rows, ReadHeader } from "./parts.js";
import { KnownFailingPolicyRow } from "../admin/how-we-work/KnownFailingPolicyRow.js";
export function CompanyRulesReadScreen() {
 const { orgName } = useReadContext();
 return <div className="g4-page"><ReadHeader crumbs={["Company"]} title="Rules" />
  <Block title={`Rules for every project in ${orgName}`} className="g4-rules-block"><Rows>
   <KnownFailingPolicyRow />
   <Row label="Project instructions"><Fact>Instructions in a project&#8217;s repo apply only to that project.</Fact><Fact>A project&#8217;s How we work page explains its repository instructions and the checks that apply.</Fact></Row>
   <Row label="Company rules"><Fact>Company rules are written in <Link to="/app/admin/settings">Company settings</Link>, not on this page.</Fact><Fact>They aren&#8217;t applied to tasks yet. Each project&#8217;s own rules still apply.</Fact></Row>
  </Rows>
  <p className="g4-quiet g4-foot">Project rules are on each project&#8217;s How we work page, which says that these apply on top. A task keeps the versions it started with. <Link to="/app/admin/ai-spending#ai-models">AI models for each step</Link></p></Block></div>;
}
