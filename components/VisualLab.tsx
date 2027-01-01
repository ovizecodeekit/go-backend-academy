"use client";
import { useState, useEffect } from "react";
import ScenarioPlayer from "./ScenarioPlayer";
import { scenarios } from "../lib/scenarios";
import ExtraSimulation from "./ExtraSimulation";
import { channelAction } from "../lib/progress";
export default function VisualLab({
  initial = "channel",
}: {
  initial?: string;
}) {
  const [tab, setTab] = useState(initial);
  const [capacity, setCapacity] = useState(3);
  const [state, setState] = useState({
    queue: [] as string[],
    closed: false,
    next: 1,
  });
  const [logs, setLogs] = useState<string[]>([]);
  const [timeout, setTimeoutValue] = useState(2),
    [duration, setDuration] = useState(4);
  const [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1);
  const [jobs, setJobs] = useState(5),
    [stopped, setStopped] = useState(false);
  const steps = [
    "Create context and WaitGroup",
    "Start two worker goroutines",
    "Submit three jobs",
    "Workers receive two jobs",
    "Deadline expires",
    "Processing functions return errors",
    "Workers call Done; counter is zero",
    "Main resumes",
  ];
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(
      () => setStep((s) => Math.min(7, s + 1)),
      1250 / speed,
    );
    return () => clearInterval(t);
  }, [playing, speed]);
  useEffect(() => {
    if (step === 7) setPlaying(false);
  }, [step]);
  const reset = () => {
    setState({ queue: [], closed: false, next: 1 });
    setLogs([]);
    setJobs(5);
    setStopped(false);
    setStep(0);
    setPlaying(false);
  };
  const log = (message: string) => setLogs((l) => [message, ...l].slice(0, 8));
  const act = (a: "send" | "receive" | "close") => {
    const r = channelAction(state, a, capacity);
    setState(r.state);
    log(r.message);
  };
  return (
    <div className="lab panel">
      <div className="tabs">
        {[
          ["channel", "Channels"],
          ["context", "Cancellation"],
          ["pool", "Worker pool"],
          ["select", "Select"],
          ["pointers", "Pointers"],
          ["waitgroup", "WaitGroup"],
          ["mutex", "Mutex"],
          ["transaction", "Transactions"],
          ["scenarios", "More execution models"],
        ].map(([id, title]) => (
          <button
            className={
              tab === id ||
              (id === "scenarios" && scenarios.some((s) => s.id === tab))
                ? "active"
                : ""
            }
            key={id}
            onClick={() => {
              setTab(id);
              reset();
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <p className="muted">Conceptual simulation · not actual Go execution</p>
      {(tab === "scenarios" || scenarios.some((s) => s.id === tab)) && (
        <ScenarioPlayer
          key={tab}
          initial={tab === "scenarios" ? "variables" : tab}
        />
      )}
      {["pointers", "waitgroup", "mutex", "transaction"].includes(tab) && (
        <ExtraSimulation key={tab} kind={tab} />
      )}
      {tab === "channel" && (
        <>
          <h3>Buffered channel</h3>
          <label>
            Capacity{" "}
            <select
              value={capacity}
              onChange={(e) => {
                setCapacity(+e.target.value);
                reset();
              }}
            >
              {[1, 2, 3, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <div className="channel-diagram">
            <div className="node">Sender</div>
            <span>→</span>
            <div className={"buffer " + (state.closed ? "closed" : "")}>
              {Array.from({ length: capacity }, (_, i) => (
                <div
                  key={i}
                  className={state.queue[i] ? "slot filled" : "slot"}
                >
                  {state.queue[i] || "—"}
                </div>
              ))}
            </div>
            <span>→</span>
            <div className="node">Receiver</div>
          </div>
          <p>
            {state.queue.length}/{capacity} occupied ·{" "}
            {state.closed ? "Closed" : "Open"}
          </p>
          <div className="actions">
            <button onClick={() => act("send")}>Send job</button>
            <button onClick={() => act("receive")}>Receive</button>
            <button disabled={state.closed} onClick={() => act("close")}>
              Close
            </button>
            <button onClick={reset}>Reset</button>
          </div>
        </>
      )}
      {tab === "context" && (
        <>
          <h3>Cancellation during processing</h3>
          <label>
            Deadline: {timeout}s
            <input
              type="range"
              min="1"
              max="10"
              value={timeout}
              onChange={(e) => setTimeoutValue(+e.target.value)}
            />
          </label>
          <label>
            Work duration: {duration}s
            <input
              type="range"
              min="1"
              max="10"
              value={duration}
              onChange={(e) => setDuration(+e.target.value)}
            />
          </label>
          {[
            ["Context active", timeout],
            ["time.Sleep", duration],
            ["select + timer", Math.min(timeout, duration)],
          ].map(([label, n]) => (
            <div className="timeline" key={label}>
              <span>{label}</span>
              <div className="track">
                <div
                  style={{
                    width:
                      (Number(n) / Math.max(timeout, duration)) * 100 + "%",
                  }}
                />
              </div>
              <b>{n}s</b>
            </div>
          ))}
          <p>
            {timeout === duration
              ? "Either case may win if both ready."
              : timeout < duration
                ? "Cancellation-aware work returns near deadline; Sleep cannot be interrupted."
                : "The operation can finish before its deadline."}
          </p>
        </>
      )}
      {tab === "pool" && (
        <>
          <h3>Context-aware workers</h3>
          <div className="pipeline">
            <div className="node">
              Context
              <br />
              <b>{step >= 4 ? "Cancelled" : "Active"}</b>
            </div>
            <div className="worker-grid">
              {[1, 2].map((n) => (
                <div className="node" key={n}>
                  Worker {n}
                  <br />
                  <b>
                    {step < 1
                      ? "Not started"
                      : step < 3
                        ? "Waiting"
                        : step === 3
                          ? "Processing"
                          : step < 6
                            ? "Cancelling"
                            : "Stopped"}
                  </b>
                </div>
              ))}
            </div>
            <div className="node">
              WaitGroup: {step >= 1 && step < 6 ? 2 : 0} · Jobs queued:{" "}
              {step === 2 ? 3 : step >= 3 ? 1 : 0}
            </div>
          </div>
          <p aria-live="polite">
            {step + 1}/8 · {steps[step]}
          </p>
          <input
            aria-label="Execution step"
            type="range"
            min="0"
            max="7"
            value={step}
            onChange={(e) => {
              setPlaying(false);
              setStep(+e.target.value);
            }}
          />
          <div className="actions">
            <button
              onClick={() => {
                setPlaying(false);
                setStep(0);
              }}
            >
              Reset
            </button>
            <button
              disabled={!step}
              onClick={() => {
                setPlaying(false);
                setStep((s) => s - 1);
              }}
            >
              Back
            </button>
            <button
              onClick={() => {
                if (step === 7) setStep(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? "Pause" : "Play"}
            </button>
            <button
              disabled={step === 7}
              onClick={() => {
                setPlaying(false);
                setStep((s) => s + 1);
              }}
            >
              Next step
            </button>
            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(e) => setSpeed(+e.target.value)}
            >
              {[0.5, 1, 2].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        </>
      )}
      {tab === "select" && (
        <>
          <h3>Ready-case selection</h3>
          <div className="worker-grid">
            <div className="node">
              ctx.Done()
              <br />
              <b>Cancelled</b>
            </div>
            <div className="node">
              jobsCh
              <br />
              <b>{jobs} buffered jobs</b>
            </div>
          </div>
          <p>Worker: {stopped ? "Stopped" : "Running"}</p>
          <div className="actions">
            <button
              disabled={stopped}
              onClick={() => {
                if (!jobs || Math.random() < 0.5) {
                  setStopped(true);
                  log("Cancellation selected; worker returned");
                } else {
                  setJobs((j) => j - 1);
                  log("Job selected; one job processed");
                }
              }}
            >
              Execute select
            </button>
            <button onClick={reset}>Reset</button>
          </div>
        </>
      )}
      {logs.length > 0 && (
        <div className="logs" aria-live="polite">
          {logs.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      )}
    </div>
  );
}
