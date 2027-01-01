"use client";
import { useEffect, useState } from "react";
import { scenarios } from "../lib/scenarios";
export default function ScenarioPlayer({ initial }: { initial: string }) {
  const [id, setId] = useState(initial),
    [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1);
  const scene = scenarios.find((x) => x.id === id) || scenarios[0];
  const current = scene.steps[step] || scene.steps[0];
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(
      () => setStep((n) => Math.min(n + 1, scene.steps.length - 1)),
      1300 / speed,
    );
    return () => clearInterval(timer);
  }, [playing, speed, scene]);
  useEffect(() => {
    if (step === scene.steps.length - 1) setPlaying(false);
  }, [step, scene]);
  return (
    <div>
      <label>
        Choose execution model{" "}
        <select
          value={scene.id}
          onChange={(e) => {
            setId(e.target.value);
            setStep(0);
            setPlaying(false);
          }}
        >
          {scenarios.map((x) => (
            <option value={x.id} key={x.id}>
              {x.title}
            </option>
          ))}
        </select>
      </label>
      <h3>{scene.title}</h3>
      <div className="worker-grid">
        {Object.entries(current.state).map(([key, val]) => (
          <div className="node" key={key}>
            <span>{key}</span>
            <br />
            <b>{val}</b>
          </div>
        ))}
      </div>
      <div className="logs">
        <b>
          Executing step {step + 1}/{scene.steps.length}
        </b>
        <br />
        {current.line}
      </div>
      <p aria-live="polite">{current.why}</p>
      <input
        type="range"
        aria-label="Scenario step"
        min={0}
        max={scene.steps.length - 1}
        value={step}
        onChange={(e) => {
          setPlaying(false);
          setStep(+e.target.value);
        }}
      />
      <div className="actions">
        <button
          onClick={() => {
            setStep(0);
            setPlaying(false);
          }}
        >
          Reset
        </button>
        <button
          disabled={!step}
          onClick={() => {
            setStep((n) => n - 1);
            setPlaying(false);
          }}
        >
          Back
        </button>
        <button
          onClick={() => {
            if (step === scene.steps.length - 1) setStep(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          disabled={step === scene.steps.length - 1}
          onClick={() => {
            setStep((n) => n + 1);
            setPlaying(false);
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
      <details>
        <summary>Execution log</summary>
        <ol>
          {scene.steps.slice(0, step + 1).map((x, i) => (
            <li key={i}>
              {x.line}: {x.why}
            </li>
          ))}
        </ol>
      </details>
      <p className="muted">
        Illustrative state transitions; not actual scheduler or Go execution.
      </p>
    </div>
  );
}
