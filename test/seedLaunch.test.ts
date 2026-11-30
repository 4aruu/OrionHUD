import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { installChromeAlarmsMock } from "./chromeMock";
import { seedLaunch } from "../dev/seedLaunch";
import { getMeta, listWorkflows } from "../src/shared/db";
import { findTaskNode } from "../src/shared/taskTree";
import { latestNextStep } from "../src/shared/savePoints";

describe("seedLaunch", () => {
  beforeEach(() => {
    installChromeAlarmsMock();
  });

  it("stores the story", async () => {
    await seedLaunch();
    const wfs = await listWorkflows();
    expect(wfs).toHaveLength(1);
    const wf = wfs[0]!;
    expect(wf.name).toBe("Real-time sync engine");

    const meta = await getMeta();
    const task = findTaskNode(wf.rootNodes, meta.currentActiveNodeId!);
    expect(task?.title).toBe("Write the merge function");
    expect(task?.status).toBe("ACTIVE");
    // The Now card must show a running timer, not "Timebox ended".
    expect(task!.startedAt! + task!.allocatedTimeMs!).toBeGreaterThan(Date.now());
    const parent = findTaskNode(wf.rootNodes, task!.parentId!);
    expect(parent?.title).toBe("Conflict resolution");
    expect(parent?.subTasks.map((s) => s.status)).toEqual(["DONE", "ACTIVE", "PENDING"]);

    expect(latestNextStep(task!.savePoints)).toBe("Handle concurrent edits");
    const sp = task!.savePoints[0]!;
    expect(sp.trigger).toBe("idle");
    expect(sp.tabs).toHaveLength(4);
    expect(sp.tabs.filter((t) => t.url.startsWith("https://claude.ai/"))).toHaveLength(1);
    expect(task!.microNotes.filter((m) => m.kind === "decision")).toHaveLength(2);
    expect(wf.inbox).toHaveLength(1);
  });
});

describe("loadSeed", () => {
  beforeEach(() => {
    installChromeAlarmsMock();
  });

  it("dispatches by name: launch story for 'launch', demo otherwise", async () => {
    const { loadSeed } = await import("../dev/loadSeed");
    await loadSeed("launch");
    expect((await listWorkflows()).map((w) => w.name)).toEqual(["Real-time sync engine"]);
    await loadSeed("");
    expect((await listWorkflows()).map((w) => w.name)).toContain("Payments API v2");
    await loadSeed(null);
    expect((await listWorkflows()).map((w) => w.name)).toContain("Payments API v2");
  });
});
