import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mergeWorkspaceState } from "./mergeState.ts";

type Task = { id: string; title: string; status?: string };
type S = { settings: { name: string; energyMode: string }; tasks: Task[] };

const base: S = {
  settings: { name: "Kay", energyMode: "mid" },
  tasks: [
    { id: "a", title: "Pay rent" },
    { id: "b", title: "Email prof" },
  ],
};

describe("mergeWorkspaceState", () => {
  it("keeps tasks added on both devices", () => {
    const local = { ...base, tasks: [...base.tasks, { id: "c", title: "Laptop task" }] };
    const remote = { ...base, tasks: [...base.tasks, { id: "d", title: "Phone task" }] };
    const merged = mergeWorkspaceState(base, local, remote);
    assert.deepEqual(
      merged.tasks.map((t) => t.id),
      ["a", "b", "c", "d"]
    );
  });

  it("keeps a delete from one device and an edit from the other on different items", () => {
    const local = { ...base, tasks: [base.tasks[0]] }; // deleted b
    const remote = { ...base, tasks: [{ ...base.tasks[0], status: "done" }, base.tasks[1]] };
    const merged = mergeWorkspaceState(base, local, remote);
    assert.deepEqual(merged.tasks, [{ id: "a", title: "Pay rent", status: "done" }]);
  });

  it("keeps an item that one device edited and the other deleted", () => {
    const local = { ...base, tasks: [base.tasks[0]] }; // deleted b
    const remote = { ...base, tasks: [base.tasks[0], { id: "b", title: "Email prof today" }] };
    const merged = mergeWorkspaceState(base, local, remote);
    assert.deepEqual(
      merged.tasks.map((t) => t.title),
      ["Pay rent", "Email prof today"]
    );
  });

  it("merges different settings fields, and this device wins on the same field", () => {
    const local = { ...base, settings: { name: "Kay L", energyMode: "low" } };
    const remote = { ...base, settings: { name: "Kay", energyMode: "high" } };
    const merged = mergeWorkspaceState(base, local, remote);
    assert.deepEqual(merged.settings, { name: "Kay L", energyMode: "low" });

    const remote2 = { ...base, settings: { name: "Kay", energyMode: "high" } };
    const local2 = { ...base, settings: { name: "Kay L", energyMode: "mid" } };
    assert.deepEqual(mergeWorkspaceState(base, local2, remote2).settings, {
      name: "Kay L",
      energyMode: "high",
    });
  });

  it("without a base, keeps everything from both sides", () => {
    const local = { ...base, tasks: [base.tasks[0]] };
    const remote = { ...base, tasks: [base.tasks[1]] };
    const merged = mergeWorkspaceState(null, local, remote);
    assert.deepEqual(
      merged.tasks.map((t) => t.id),
      ["a", "b"]
    );
  });
});
