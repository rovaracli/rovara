// The Browser testing page on its own route: /app/projects/{name}/browser-testing, opened from the "Also set up" section of the project's Settings tab.
import { useParams } from "react-router";
import { BrowserTestingPage } from "./BrowserTestingPage.js";
import { NotFound } from "../../../shell/NotFound.js";
import { MantineDesktopArea } from "../../../design/MantineDesktopArea.js";

export function BrowserTestingScreen() {
  const { name } = useParams();
  return <MantineDesktopArea>{name === undefined ? <NotFound /> : <BrowserTestingPage key={name} project={name} />}</MantineDesktopArea>;
}
