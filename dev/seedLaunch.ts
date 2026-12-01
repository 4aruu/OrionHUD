// Launch data for the store screenshots and the LinkedIn image (?seed=launch):
// a sync-engine workflow you left 42 minutes ago, mid-task, with a next step,
// a Claude thread among four tabs, two decisions and one inbox item.

import { commitMeta, putWorkflows } from "../src/shared/db";
import type { IWorkflowState } from "../src/shared/types";
import { makeTaskFactory } from "./seedHelpers";

export interface LaunchSeedOptions {
  /**
   * No third-party product names (?nobrands, the store screenshots): the AI
   * chat lives on a host the panel doesn't recognise, so it reads as a plain
   * tab ("Reopen 4 tabs", not "incl. Claude") and the notes name no product.
   */
  unbranded?: boolean;
}

export async function seedLaunch({ unbranded = false }: LaunchSeedOptions = {}): Promise<void> {
  const task = makeTaskFactory("launch");
  const now = Date.now();
  const away = now - 42 * 60_000;
  const chat = unbranded
    ? { url: "https://chat.example.com/c/9b2e41", kind: "page" as const, vendor: null, with: "the AI chat" }
    : { url: "https://claude.ai/chat/9b2e41", kind: "ai-thread" as const, vendor: "Claude", with: "Claude" };
  // The docs tab's title names its site; unbranded, it names the page only.
  const docsTitle = unbranded ? "structuredClone() - Web API reference" : "structuredClone() - MDN";

  const merge = task("Write the merge function", [], {
    status: "ACTIVE",
    startedAt: away - 20 * 60_000,
    allocatedTimeMs: 90 * 60_000,
    microNotes: [
      { id: "d1", content: `Last-writer-wins per field, not per document (agreed with ${chat.with} after comparing CRDT options)`, kind: "decision", timestamp: away - 600_000, isActionableCommand: false, sourceUrl: chat.url },
      { id: "d2", content: "Merge stays pure: the edit log is the only input", kind: "decision", timestamp: away - 300_000, isActionableCommand: false, sourceUrl: null },
    ],
    savePoints: [
      {
        id: "sp1",
        createdAt: away,
        trigger: "idle",
        nextStep: "Handle concurrent edits",
        tabsSource: "window",
        tabs: [
          { url: chat.url, title: "Merge strategy for concurrent edits", kind: chat.kind, vendor: chat.vendor },
          { url: "https://github.com/acme/sync-engine/pull/87", title: "PR #87 · edit log", kind: "page", vendor: null },
          { url: "https://developer.mozilla.org/en-US/docs/Web/API/structuredClone", title: docsTitle, kind: "page", vendor: null },
          { url: "https://crdt.tech/", title: "CRDT Resources", kind: "page", vendor: null },
        ],
      },
    ],
  });
  const conflict = task(
    "Conflict resolution",
    [task("Model the edit log", [], { status: "DONE", completedAt: away - 90 * 60_000 }), merge, task("Property tests")],
    { isMilestone: true }
  );
  const protocol = task("Sync protocol", [task("Define the wire format"), task("Reconnect and backoff")], { isMilestone: true });

  const wf: IWorkflowState = {
    id: "launch-wf",
    name: "Real-time sync engine",
    category: "software",
    createdAt: now - 3 * 86_400_000,
    globalGracePeriodMins: 5,
    blacklistedDomains: ["reddit.com", "x.com"],
    rootNodes: [conflict, protocol],
    inbox: [
      { id: "i1", text: "Look into tombstone cleanup for deleted fields", createdAt: away - 900_000, taskId: merge.id, sourceUrl: "https://github.com/acme/sync-engine/pull/87" },
    ],
  };
  await putWorkflows([wf]);
  await commitMeta({ activeWorkflowId: wf.id, currentActiveNodeId: merge.id, lastActiveTimestamp: away, blacklistedSince: null, lastResumeShownAt: null });
}
