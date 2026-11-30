import "./chromeShim";
import "../src/shared/themeBoot";
import "../src/shared/tokens.css";
import "../src/sidepanel/index.css";

// A real side panel never restores scroll; match that on harness reloads.
history.scrollRestoration = "manual";

async function boot() {
  const params = new URLSearchParams(location.search);
  if (params.has("reset")) {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase("orion-hud");
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  }
  if (params.has("seed")) {
    if (params.get("seed") === "launch") {
      const { seedLaunch } = await import("./seedLaunch");
      await seedLaunch();
    } else {
      const { seedDemo } = await import("./seed");
      await seedDemo();
    }
  }
  const [{ default: React }, { default: ReactDOM }, { default: App }] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    import("../src/sidepanel/App"),
  ]);
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

void boot();
