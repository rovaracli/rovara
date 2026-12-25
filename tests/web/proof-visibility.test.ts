// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { observeProofRow } from "../../packages/ui/src/screens/task-view/proof-visibility.js";

afterEach(() => { vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals(); });
it("requires two continuous seconds in an active, unfolded Proof row", () => {
 vi.useFakeTimers();
 let show: (yes: boolean) => void = () => {};
 vi.stubGlobal("IntersectionObserver", class {
  constructor(cb: (entries: unknown[]) => void) { show = yes => cb([{ isIntersecting: yes, intersectionRatio: yes ? 1 : 0 }]); }
  observe() {} disconnect() {}
 });
 const row = document.createElement("li"), details = document.createElement("details");
 details.append(row);document.body.append(details);
 vi.spyOn(row, "getClientRects").mockReturnValue({ length: 1 } as DOMRectList);
 vi.spyOn(document, "hasFocus").mockReturnValue(true);
 const emit = vi.fn(), cleanup = observeProofRow(row, emit);
 show(true);vi.advanceTimersByTime(3000);expect(emit).not.toHaveBeenCalled();
 details.open = true;show(true);vi.advanceTimersByTime(1900);show(false);vi.advanceTimersByTime(500);expect(emit).not.toHaveBeenCalled();
 show(true);vi.advanceTimersByTime(1900);window.dispatchEvent(new Event("blur"));vi.advanceTimersByTime(500);expect(emit).not.toHaveBeenCalled();
 window.dispatchEvent(new Event("focus"));vi.advanceTimersByTime(2000);expect(emit).toHaveBeenCalledTimes(1);
 show(false);show(true);vi.advanceTimersByTime(3000);expect(emit).toHaveBeenCalledTimes(1);
 cleanup();details.remove();
});
