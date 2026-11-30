/** Harness seed dispatch for `?seed` / `?seed=launch`: "launch" loads the launch story, anything else the demo. */
export async function loadSeed(name: string | null): Promise<void> {
  if (name === "launch") {
    const { seedLaunch } = await import("./seedLaunch");
    await seedLaunch();
  } else {
    const { seedDemo } = await import("./seed");
    await seedDemo();
  }
}
