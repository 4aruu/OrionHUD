import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { installChromeAlarmsMock } from "./chromeMock";
import { seedLaunch } from "../dev/seedLaunch";
import { getMeta, listWorkflows } from "../src/shared/db";
import { findTaskNode } from "../src/shared/taskTree";
import { classifyUrl, latestNextStep } from "../src/shared/savePoints";
import type { IWorkflowState } from "../src/shared/types";
import { THIRD_PARTY_BRANDS } from "../scripts/launch/scenes.mjs";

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

describe("seedLaunch({ unbranded }) for the store screenshots", () => {
  beforeEach(() => {
    installChromeAlarmsMock();
  });

  it("names no third-party product: the AI chat is a plain tab, and no text or link names a brand", async () => {
    await seedLaunch({ unbranded: true });
    const [wf] = await listWorkflows();
    const urls: string[] = [];
    const visit = (nodes: IWorkflowState["rootNodes"]) => {
      for (const n of nodes) {
        for (const sp of n.savePoints) for (const t of sp.tabs) urls.push(t.url);
        for (const m of n.microNotes) if (m.sourceUrl) urls.push(m.sourceUrl);
        visit(n.subTasks);
      }
    };
    visit(wf!.rootNodes);
    for (const i of wf!.inbox) if (i.sourceUrl) urls.push(i.sourceUrl);
    expect(urls.length).toBeGreaterThan(4);
    for (const url of urls) expect(classifyUrl(url).vendor, url).toBeNull();

    const json = JSON.stringify(wf);
    for (const brand of THIRD_PARTY_BRANDS) expect(json, brand).not.toMatch(new RegExp(`(^|[^\\w])${brand}(?![\\w])`));
    // Still the same story: four tabs saved with the next step.
    const task = findTaskNode(wf!.rootNodes, (await getMeta()).currentActiveNodeId!);
    expect(task!.savePoints[0]!.tabs).toHaveLength(4);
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
