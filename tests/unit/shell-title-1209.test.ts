// The served page's tab title names a labelled environment ("Rovara (Beta)"); production keeps "Rovara".
import { describe, expect, it } from "vitest";
import { renderShell } from "../../packages/web/src/server/shell.js";

const INDEX = '<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Rovara</title></head><body><div id="root"></div><script type="module" crossorigin src="./assets/index-abc123.js"></script></body></html>';
describe("renderShell's tab title", () => {
  it("is 'Rovara (Beta)' for a labelled environment and 'Rovara' with none", () => {
    expect(renderShell(INDEX, "https://app.example", "nonce1", { label: "Beta" })).toContain("<title>Rovara (Beta)</title>");
    expect(renderShell(INDEX, "https://app.example", "nonce1")).toContain("<title>Rovara</title>");
    expect(renderShell(INDEX, "https://app.example", "nonce1", { slackLinkCommand: true })).toContain("<title>Rovara</title>");
  });
  it("never puts a label that is not a short plain word into the title", () => {
    for (const label of ["<b>Beta</b>", "Beta</title><script>", "", "x".repeat(40), "1Beta"]) expect(renderShell(INDEX, "https://app.example", "nonce1", { label })).toContain("<title>Rovara</title>");
  });
});
