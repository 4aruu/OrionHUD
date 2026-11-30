import type { ITaskNode } from "../src/shared/types";

/** Builds task nodes with ids `${prefix}-1`, `${prefix}-2`, … (the counter is per factory). */
export function makeTaskFactory(prefix: string): (title: string, subTasks?: ITaskNode[], extra?: Partial<ITaskNode>) => ITaskNode {
  let n = 0;
  return (title, subTasks = [], extra = {}) => {
    const id = `${prefix}-${++n}`;
    return {
      id,
      parentId: null,
      title,
      status: "PENDING",
      allocatedTimeMs: null,
      timeRemainingMs: null,
      startedAt: null,
      completedAt: null,
      targetUrl: null,
      isMilestone: false,
      collapsed: false,
      microNotes: [],
      savePoints: [],
      subTasks: subTasks.map((s) => ({ ...s, parentId: id })),
      ...extra,
    };
  };
}
