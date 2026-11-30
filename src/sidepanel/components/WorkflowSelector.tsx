import { useRef, useState } from "react";
import type { IAppMeta, IWorkflowState } from "../../shared/types";
import { leafProgress, walk } from "../../shared/taskTree";
import { LIMITS, validateWorkflowName } from "../../shared/validators";
import { categoryOf } from "../lib/categories";
import { formatAgo } from "../lib/format";
import { startTask } from "../lib/startTask";
import type { Ui } from "../lib/ui";
import { useBusy } from "../hooks/useBusy";
import { BrandName } from "./BrandName";
import { BusyButton } from "./Buttons";

interface Props {
  workflows: IWorkflowState[];
  meta: IAppMeta;
  now: number;
  ui: Ui;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onSettings: () => void;
}

function lastSaved(wf: IWorkflowState): number | null {
  let t: number | null = null;
  walk(wf.rootNodes, (n) => {
    const c = n.savePoints[0]?.createdAt;
    if (c !== undefined && (t === null || c > t)) t = c;
  });
  return t;
}

const START_HINT = "Type what you're working on, like “Fix the login bug”.";

/** The empty panel: one line starts a task, the same as the welcome tab's step 1. */
function QuickStart({ ui, onOpen, onCreate, onSettings }: Pick<Props, "ui" | "onOpen" | "onCreate" | "onSettings">) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, run] = useBusy();
  const inputRef = useRef<HTMLInputElement>(null);

  async function start() {
    if (!validateWorkflowName(value)) {
      setError(START_HINT);
      inputRef.current?.focus();
      return;
    }
    const started = await run(() => ui.run(() => startTask(value)));
    if (started) onOpen(started.workflowId);
  }

  return (
    <div className="onboard">
      <h2 id="quick-start-title">What are you working on right now?</h2>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          void start();
        }}
      >
        <input
          ref={inputRef}
          autoFocus
          value={value}
          maxLength={LIMITS.workflowName}
          placeholder="e.g. Fix the login bug"
          aria-labelledby="quick-start-title"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "quick-start-error" : "quick-start-about"}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
        />
        <BusyButton className="btn btn-primary" type="submit" busy={busy}>
          Start
        </BusyButton>
      </form>
      {error && (
        <p id="quick-start-error" className="error" role="alert">
          {error}
        </p>
      )}
      <p id="quick-start-about" className="muted small">
        When you switch, step away or close the browser, <BrandName /> saves your place: your next step, your tabs and your AI chats.
      </p>
      <p className="onboard-links">
        <button className="link-btn" onClick={onCreate}>
          Plan something bigger
        </button>
        <button className="link-btn" onClick={onSettings}>
          Import a backup
        </button>
      </p>
    </div>
  );
}

export function WorkflowSelector({ workflows, meta, now, ui, onOpen, onCreate, onSettings }: Props) {
  if (workflows.length === 0) {
    return <QuickStart ui={ui} onOpen={onOpen} onCreate={onCreate} onSettings={onSettings} />;
  }

  const sorted = [...workflows].sort((a, b) => {
    if (a.id === meta.activeWorkflowId) return -1;
    if (b.id === meta.activeWorkflowId) return 1;
    return (lastSaved(b) ?? b.createdAt) - (lastSaved(a) ?? a.createdAt);
  });

  return (
    <div className="selector">
      <div className="selector-head">
        <h2>Projects</h2>
        <button className="icon-btn" aria-label="Settings" data-tip="Settings" onClick={onSettings}>
          ⚙
        </button>
      </div>
      <ul className="wf-list">
        {sorted.map((wf) => {
          const p = leafProgress(wf.rootNodes);
          const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
          const cat = categoryOf(wf.category);
          const saved = lastSaved(wf);
          const active = wf.id === meta.activeWorkflowId;
          return (
            <li key={wf.id}>
              <button className={`wf-card ${active ? "wf-card-active" : ""}`} onClick={() => onOpen(wf.id)}>
                <span className="wf-body">
                  <span className="wf-name">
                    {wf.name} {active && <span className="badge-now">Active</span>}
                  </span>
                  <span className="bar" aria-hidden="true">
                    <span style={{ transform: `scaleX(${pct / 100})` }} />
                  </span>
                  <span className="muted small">
                    {cat ? `${cat.label} · ` : ""}{p.done}/{p.total} done{saved ? ` · saved ${formatAgo(now - saved)}` : ""}
                    {wf.inbox.length ? ` · ${wf.inbox.length} in inbox` : ""}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button className="btn btn-primary btn-full" onClick={onCreate}>
        New project
      </button>
    </div>
  );
}
