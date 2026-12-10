// One-plan D5: Give work has no Quick/Full radios. Rovara's pick shows as one line with one switch; a test that wants a path presses the switch until the line says it.
import { fireEvent, screen } from "@testing-library/react";
import { PICK_WORDS } from "../../../packages/ui/src/screens/session/StartComposer.js";

/** Makes the start box show `path` ("quick" is Just do it, "full" is Plan first), pressing the switch only when it shows the other. */
export function pickPath(path: "quick" | "full"): void {
 const toggle = screen.getByTestId("start-path-switch");
 if (toggle.textContent === PICK_WORDS[path === "full" ? "quick" : "full"].switchTo) fireEvent.click(toggle);
}
/** The path the start box says Start will use. */
export function shownPath(): "quick" | "full" {
 return screen.getByTestId("start-path-switch").textContent === PICK_WORDS.full.switchTo ? "full" : "quick";
}
