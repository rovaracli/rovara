// @vitest-environment jsdom
// Beta rerun 2026-12-14 (RR1214), the Cloud side:
//   RR1214-8a  the pull request address in a locked button's reason ("Waiting on a GitHub review") is a link, not plain text.
//   RR1214-7   a key typed into a text field, or while one is being filled in, is text and never a shortcut; Give work takes focus.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { Button } from "../../packages/ui/src/design/Button.js";
import { isTextEntry, isTypingKey } from "../../packages/ui/src/design/typing.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

afterEach(cleanup);

const LOCK = "GitHub needs an approving review before this can merge. Rovara never works around GitHub's rules, so get it approved on GitHub. Open the pull request: https://github.com/abhishek255/fx-ci-gated/pull/8";

describe("RR1214-8a: the address in a locked button's reason is a link", () => {
  it("draws the pull request as an anchor that opens in a new tab, and keeps the rest of the sentence as text", () => {
    renderUi(h(MantineDesktopArea, null, h(Button, { lockedReason: LOCK }, "Merge")));
    const link = screen.getByRole("link", { name: "https://github.com/abhishek255/fx-ci-gated/pull/8" });
    expect(link.getAttribute("href")).toBe("https://github.com/abhishek255/fx-ci-gated/pull/8");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    const reason = link.closest(".rv-button-locked-reason");
    expect(reason?.textContent).toContain("Locked: GitHub needs an approving review");
    expect(reason?.textContent?.endsWith("/pull/8")).toBe(true);
  });

  it("review: the locked button with a link in its reason passes axe, and the link is a tab stop of its own outside the button", async () => {
    const { container } = renderUi(h(MantineDesktopArea, null, h(Button, { lockedReason: LOCK }, "Merge")));
    await expectNoAxeViolations(container);
    const link = screen.getByRole("link");
    expect(link.closest("button")).toBeNull();
    link.focus();
    expect(document.activeElement).toBe(link);
  });

  it("review: a link-shaped address that is not plain https github.com is never a link (http, a look-alike host, a user part)", () => {
    for (const reason of ["See https://github.com.evil.example/x", "See https://github.com@evil.example/x", "See javascript:alert(1)//https://github.com/x", "See https://gist.github.com/a"]) {
      renderUi(h(MantineDesktopArea, null, h(Button, { lockedReason: reason }, "Merge")));
      for (const link of screen.queryAllByRole("link")) expect(new URL(link.getAttribute("href")!).hostname, reason).toBe("github.com");
      cleanup();
    }
  });

  it("makes no link of a reason with no GitHub address or with another host's", () => {
    renderUi(h(MantineDesktopArea, null, h(Button, { lockedReason: "Waiting for http://github.com/a/b and https://example.com/x" }, "Merge")));
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("RR1214-7: a key typed into a text field is never a shortcut", () => {
  // `<tr>` and friends need their table; the markup is read inside the right parent, and the element asked for is the one marked data-t, else the first.
  const el = (html: string): Element => { const host = document.createElement(html.startsWith("<tr") ? "table" : "div"); host.innerHTML = html.startsWith("<tr") ? `<tbody>${html}</tbody>` : html; document.body.append(host); return host.querySelector("[data-t]") ?? host.querySelector("tr") ?? host.firstElementChild!; };
  it("knows every place a person types text", () => {
    for (const html of ["<textarea></textarea>", "<input type=text>", "<input>", "<input type=search>", "<select></select>", "<div contenteditable=true></div>", "<div role=textbox></div>", "<div role=combobox><span data-t>x</span></div>"]) {
      expect(isTextEntry(el(html)), html).toBe(true);
    }
  });
  it("does not take a button, a link, a row, a check box or a radio for a text field", () => {
    for (const html of ["<button></button>", "<a href=#>x</a>", "<tr tabindex=0></tr>", "<input type=checkbox>", "<input type=radio>", "<input type=submit>", "<div contenteditable=false></div>"]) {
      expect(isTextEntry(el(html)), html).toBe(false);
    }
  });
  it("reads a key as typing when it comes from a text field, while composing, or with a modifier", () => {
    const row = el("<tr tabindex=0></tr>"), text = el("<textarea></textarea>");
    expect(isTypingKey({ target: row })).toBe(false);
    expect(isTypingKey({ target: text })).toBe(true);
    expect(isTypingKey({ target: row, isComposing: true })).toBe(true);
    expect(isTypingKey({ target: row, nativeEvent: { isComposing: true } })).toBe(true);
    expect(isTypingKey({ target: row, metaKey: true })).toBe(true);
    expect(isTypingKey({ target: null })).toBe(false);
  });
});
