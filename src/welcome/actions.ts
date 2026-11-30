// Data actions behind the welcome page. Validation failures surface as OrionError.
// Starting a task and the "Save without the shortcut" button use the panel's
// startTask / saveMyPlace (src/sidepanel/lib/startTask.ts).

import { validateNextStep } from "../shared/validators";
import { recordSavePoint, startWorkflow } from "../shared/workflowActions";

export async function pickUpTask(workflowId: string, taskId: string): Promise<void> {
  await startWorkflow(workflowId, taskId);
}

/**
 * The shortcut flow: after the shortcut's own save point lands, called once to
 * attach the typed next step (on its own save point). Returns false (no write)
 * when empty. Don't call it after saveMyPlace.
 */
export async function attachNextStep(workflowId: string, taskId: string, nextStep: string): Promise<boolean> {
  const step = validateNextStep(nextStep);
  if (!step) return false;
  await recordSavePoint(workflowId, taskId, { trigger: "manual", nextStep: step });
  return true;
}
