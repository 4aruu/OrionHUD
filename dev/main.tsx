import "./chromeShim";
import "../src/shared/themeBoot";
import "../src/shared/tokens.css";
import "../src/sidepanel/index.css";

// A real side panel never restores scroll; match that on harness reloads.
history.scrollRestoration = "manual";

async function boot() {
  const params = new URLSearchParams(location.search);
  // ?notabs: tab memory off, so save points keep no tabs from the shim's fake window.
  const shim = (globalThis as unknown as { __orionShim: { setTabsGranted(v: boolean): void; setUnbranded(v: boolean): void } }).__orionShim;
  if (params.has("notabs")) shim.setTabsGranted(false);
  // ?nobrands: no third-party product names anywhere (the store screenshots).
  const unbranded = params.has("nobrands");
  shim.setUnbranded(unbranded);
  if (params.has("reset")) {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase("orion-hud");
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  }
  if (params.has("seed")) {
    const { loadSeed } = await import("./loadSeed");
    await loadSeed(params.get("seed"), { unbranded });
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
