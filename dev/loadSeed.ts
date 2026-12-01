import type { LaunchSeedOptions } from "./seedLaunch";

/**
 * Harness seed dispatch for `?seed` / `?seed=launch`: "launch" loads the launch
 * story, anything else the demo. `options` reach the launch story only.
 */
export async function loadSeed(name: string | null, options: LaunchSeedOptions = {}): Promise<void> {
  if (name === "launch") {
    const { seedLaunch } = await import("./seedLaunch");
    await seedLaunch(options);
  } else {
    const { seedDemo } = await import("./seed");
    await seedDemo();
  }
}
