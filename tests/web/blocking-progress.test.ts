// @vitest-environment jsdom
// The full-screen blocking progress screen: step label, bar and percentage; nothing behind it can be reached; an error with Retry.
import { expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { BlockingProgress } from "../../packages/ui/src/design/BlockingProgress.js";
import { setupPercent } from "../../packages/ui/src/screens/session/TaskSetupOverlay.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

function page(overlay: Parameters<typeof BlockingProgress>[0], behind = vi.fn()) {
 const ui = renderUi(h("div", {}, h("button", { type: "button", onClick: behind }, "Behind"), h(BlockingProgress, overlay)));
 return { ...ui, behind };
}

it("shows the title, the step, a progress bar and its percentage", () => {
 const p = page({ open: true, title: "Setting up your task", step: "Getting the repository ready", percent: 41.6, note: "Estimated." });
 const dialog = screen.getByRole("dialog", { name: "Setting up your task" });
 expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
 expect(screen.getByTestId("blocking-progress-step").textContent).toBe("Getting the repository ready");
 const bar = screen.getByRole("progressbar", { name: "Getting the repository ready" });
 expect(bar.getAttribute("aria-valuenow")).toBe("42");
 expect(bar.getAttribute("aria-valuetext")).toBe("42%");
 expect(screen.getByTestId("blocking-progress-percent").textContent).toBe("42%");
 expect(screen.getByText("Estimated.")).toBeTruthy();
 p.unmount();
});

it("clamps the percentage to 0 to 100", () => {
 const p = page({ open: true, title: "T", step: "S", percent: 140 });
 expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
 p.rerender(h("div", {}, h(BlockingProgress, { open: true, title: "T", step: "S", percent: Number.NaN })));
 expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
 p.unmount();
});

it("blocks the rest of the app: hidden from assistive technology, no pointer input, Escape does nothing", () => {
 const p = page({ open: true, title: "Setting up your task", step: "S", percent: 10 });
 expect(screen.queryByRole("button", { name: "Behind" })).toBeNull();
 expect(document.body.style.pointerEvents).toBe("none");
 fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
 fireEvent.pointerDown(document.body);
 expect(screen.getByRole("dialog", { name: "Setting up your task" })).toBeTruthy();
 expect(document.activeElement === document.body || screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
 p.unmount();
});

it("shows the error and a Retry button in place of the bar, and focuses Retry", () => {
 const onRetry = vi.fn(), p = page({ open: true, title: "T", step: "Getting ready", percent: 50, error: { message: "It broke.", onRetry } });
 expect(screen.queryByRole("progressbar")).toBeNull();
 expect(screen.getByRole("alert").textContent).toBe("It broke.");
 expect(screen.getByTestId("blocking-progress-step").textContent).toBe("Stopped: Getting ready");
 const retry = screen.getByRole("button", { name: "Retry" });
 expect(document.activeElement).toBe(retry);
 fireEvent.click(retry);
 expect(onRetry).toHaveBeenCalledOnce();
 p.unmount();
});

it("offers only the way out when there is nothing to retry", () => {
 const away = vi.fn(), p = page({ open: true, title: "T", step: "S", percent: 0, error: { message: "Failed." }, escape: { label: "Show the task", onClick: away } });
 expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
 const escape = screen.getByRole("button", { name: "Show the task" });
 expect(document.activeElement).toBe(escape);
 fireEvent.click(escape);
 expect(away).toHaveBeenCalledOnce();
 p.unmount();
});

it("renders nothing and blocks nothing when closed", () => {
 const p = page({ open: false, title: "T", step: "S", percent: 0 });
 expect(screen.queryByRole("dialog")).toBeNull();
 expect(screen.getByRole("button", { name: "Behind" })).toBeTruthy();
 p.unmount();
});

it("estimates setup from elapsed time: 90% at the usual five minutes, never past 95% on time alone", () => {
 expect(setupPercent(0)).toBe(0);
 expect(setupPercent(-5_000)).toBe(0);
 expect(setupPercent(150_000)).toBe(45);
 expect(setupPercent(300_000)).toBe(90);
 expect(setupPercent(900_000)).toBe(95);
 expect(setupPercent(Number.POSITIVE_INFINITY)).toBe(0);
 expect(setupPercent(10 * 60 * 60_000)).toBe(95);
});
