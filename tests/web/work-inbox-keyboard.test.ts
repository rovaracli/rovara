// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { WorkPreviewList } from "../../packages/ui/src/screens/work/WorkPreviewList.js";
import { readTaskList, workRows } from "../../packages/ui/src/api/work-read.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { ID, NOW, task } from "./support/work-fixture.js";
function fixture(selectedId: string) {
 const onOpen = vi.fn<(id: string) => void>();
 const rows = workRows(readTaskList({ tasks: [task(ID.plan, "Selected task")] }), [], NOW);
 const view = renderUi(h(MemoryRouter, { children: h(WorkPreviewList, { rows, selectedId, onSelect: () => undefined, onOpen, now: NOW.getTime() }) }));
 const row = view.container.querySelector("tbody tr")!;return { ...view, onOpen, row };
}
it("O opens the selected task exactly once and ignores modifiers and text fields", () => {
 const f = fixture(ID.plan);
 for (const modifier of ["metaKey", "ctrlKey", "altKey"]) fireEvent.keyDown(f.row, { key: "o", [modifier]: true });
 const input = document.createElement("input");f.row.querySelector("td")!.append(input);fireEvent.keyDown(input, { key: "o" });
 expect(f.onOpen).not.toHaveBeenCalled();fireEvent.keyDown(f.row, { key: "o" });expect(f.onOpen.mock.calls).toEqual([[ID.plan]]);
});

// Owner 12-13: a task row opens the task page (the Tasks peek is deleted); a lesson batch is the one row that still opens a peek. J, K, Enter and O work from the row.
function mixed() {
 const onOpen = vi.fn<(id: string) => void>(), onSelect = vi.fn<(id: string) => void>();
 const rows = workRows(readTaskList({ tasks: [task(ID.plan, "Selected task"), task(ID.running, "Second task")] }), [], NOW);
 const batch = { project: "web", lessons: [], fromYou: 0 };
 const view = renderUi(h(MemoryRouter, { children: h(WorkPreviewList, { rows, selectedId: undefined, onSelect, onOpen, lessonBatches: [batch], now: NOW.getTime() }) }));
 const trs = [...view.container.querySelectorAll("tbody tr")] as HTMLElement[];
 return { ...view, onOpen, onSelect, trs };
}
it("clicking a task row opens the task page and selects nothing", () => {
 const f = mixed();
 fireEvent.click(f.trs[0]!.querySelector("button[data-task-id]")!);
 expect(f.onOpen.mock.calls).toEqual([[f.trs[0]!.querySelector("button[data-task-id]")!.getAttribute("data-task-id")]]);
 expect(f.onSelect).not.toHaveBeenCalled();
});
it("Enter on a task row opens it once; Enter on a lesson batch row opens no task", () => {
 const f = mixed(), id = f.trs[0]!.querySelector("button[data-task-id]")!.getAttribute("data-task-id");
 fireEvent.keyDown(f.trs[0]!, { key: "Enter" });
 expect(f.onOpen.mock.calls).toEqual([[id]]);
 fireEvent.keyDown(f.trs[2]!, { key: "Enter" });
 expect(f.onOpen).toHaveBeenCalledTimes(1);
});
it("O opens the task of the row it is pressed on, and never a lesson batch as a task", () => {
 const f = mixed(), second = f.trs[1]!.querySelector("button[data-task-id]")!.getAttribute("data-task-id");
 fireEvent.keyDown(f.trs[1]!, { key: "o" });
 expect(f.onOpen.mock.calls).toEqual([[second]]);
 fireEvent.keyDown(f.trs[2]!, { key: "o" });
 expect(f.onOpen).toHaveBeenCalledTimes(1);
});
it("J and K move between rows; reaching the lesson batch row selects it (its peek), and a task row selects nothing", () => {
 const f = mixed();
 f.trs[0]!.focus();
 fireEvent.keyDown(f.trs[0]!, { key: "j" });
 expect(f.onSelect).not.toHaveBeenCalled();
 expect(document.activeElement).toBe(f.trs[1]);
 fireEvent.keyDown(f.trs[1]!, { key: "j" });
 expect(f.onSelect.mock.calls).toEqual([["lessons:web"]]);
 expect(document.activeElement).toBe(f.trs[2]);
 fireEvent.keyDown(f.trs[2]!, { key: "k" });
 expect(document.activeElement).toBe(f.trs[1]);
});
