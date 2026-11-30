# Easy start (Orion Waypoint) — design

Status: approved 2026-11-30 (option B). Ships before the first Web Store submission.

## Why

There are no users yet. The first people to install from the store must be able to name what they're
working on, save their place and come back to it without learning the extension's vocabulary.
A walk-through of a fresh install found:

1. The panel's empty state sends people to the full "New workflow" form (name, 8 kind-of-work chips,
   plan, distraction guard), while the welcome tab does the same job with one line.
2. Jargon: "workflow", "milestones and nested subtasks", "Copy brief", "Distraction guard".
3. The core action, saving your place, has no button in the panel; only the shortcut (behind `?`) and Pause.
4. With one task the name shows three times: header, Now card, plan row, under a "Workflow" label.
5. Leftover migration copy ("Used the unpacked version before?") although nobody has the unpacked version.

## Approaches

- **A. Copy and small components:** fix 1, 2, 3, 5.
- **B. A plus the one-task layout clean-up (4).** Picked by the owner.
- Merging the welcome tab into the panel was dropped: the welcome tab is already approved and works.

## Design

- **Shared actions** `src/sidepanel/lib/startTask.ts`: `startTask(title)` (creates a project and its one
  task, starts it, rolls back on failure) and `saveMyPlace(workflowId, taskId, title, nextStep)` (manual
  save point with tabs when tab memory is on). The welcome tab calls the same functions.
- **Empty panel:** "What are you working on right now?" with one input and Start; opens the new task.
  Links: "Plan something bigger" (full form) and "Import a backup".
- **Words:** user-visible "workflow" → "project"; "Copy brief" → "Copy summary"; "Distraction guard" →
  "Distracting sites". Internal names, storage keys and the agent bridge don't change.
- **Save my place:** primary button on the active task's card. Under the actions: "or press <shortcut> on
  any page", from the real binding, hidden when unbound. Mark done and Pause become secondary;
  Copy summary becomes a link-sized button.
- **Less repetition:** the header shows the kind of work only when one was picked. The Now card hides its
  title when it equals the project name and the task has no parent (kept for screen readers). With one
  task and no subtasks, a hint under the plan: "Break it into steps with +".
- **Welcome footer:** "Have a backup? Import it".

## Non-goals

No data or storage changes; no new permissions; no change to the agent bridge's tool names.

## Checks

`npm test`, `npm run typecheck`, `npm run test:e2e` (selectors updated; new: one-line start from the empty
panel, Save my place records a save point), harness walk-through at panel width in light and dark.
