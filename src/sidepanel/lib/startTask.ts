// One-line start and "Save my place": shared by the panel and the welcome tab.
// Validation failures surface as OrionError.

import { captureTabs } from "../../platform/tabs";
import { APP_NAME } from "../../shared/brand";
import { validateNextStep } from "../../shared/validators";
import { addTask, createWorkflow, deleteWorkflowCascade, recordSavePoint, startWorkflow } from "../../shared/workflowActions";

/** Creates a project named `title` holding one task of the same name, and starts it. */
export async function startTask(title: string): Promise<{ workflowId: string; taskId: string }> {
  const wf = await createWorkflow(title, 5);
  try {
    const task = await addTask(wf.id, null, title);
    await startWorkflow(wf.id, task.id);
    return { workflowId: wf.id, taskId: task.id };
  } catch (err) {
    // Not atomic: don't leave an empty workflow behind, or a retry would create a second one.
    try {
      await deleteWorkflowCascade(wf.id);
    } catch (cleanupErr) {
      // The original failure is what the user needs to hear about; the cleanup one goes to the console.
      console.warn(`[${APP_NAME}] could not remove the half-created workflow`, cleanupErr);
    }
    throw err;
  }
}

/**
 * Captures tabs (when tab memory is on) and records ONE manual save point
 * carrying `nextStep`. An empty next step is stored as null; the card keeps
 * showing the last one that was set.
 */
export async function saveMyPlace(workflowId: string, taskId: string, taskTitle: string, nextStep: string): Promise<void> {
  const { tabs, tabsSource } = await captureTabs(taskTitle);
  await recordSavePoint(workflowId, taskId, { trigger: "manual", tabs, tabsSource, nextStep: validateNextStep(nextStep) });
}
