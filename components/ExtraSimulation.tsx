"use client";
import { useState } from "react";
export default function ExtraSimulation({ kind }: { kind: string }) {
  const [balance, setBalance] = useState(100),
    [copy, setCopy] = useState(100),
    [counter, setCounter] = useState(0),
    [lock, setLock] = useState(0),
    [pending, setPending] = useState(false),
    [other, setOther] = useState(0),
    [log, setLog] = useState("Ready");
  const reset = () => {
    setBalance(100);
    setCopy(100);
    setCounter(0);
    setLock(0);
    setPending(false);
    setOther(0);
    setLog("Ready");
  };
  return (
    <div>
      {kind === "pointers" ? (
        <>
          <h3>Struct copy vs pointer</h3>
          <div className="worker-grid">
            <div className="node">
              Original account
              <br />
              <b>{balance}</b>
            </div>
            <div className="node">
              Copied account
              <br />
              <b>{copy}</b>
            </div>
          </div>
          <div className="actions">
            <button
              onClick={() => {
                setCopy((c) => c + 50);
                setLog("Value copy changed; original unchanged");
              }}
            >
              Deposit into copy
            </button>
            <button
              onClick={() => {
                setBalance((b) => b + 50);
                setLog("Pointer receiver changed original");
              }}
            >
              Deposit via pointer
            </button>
          </div>
        </>
      ) : kind === "waitgroup" ? (
        <>
          <h3>WaitGroup counter</h3>
          <div className="node">
            Counter <b>{counter}</b>
            <br />
            {pending && (counter ? "Wait blocked" : "Wait unblocked")}
          </div>
          <div className="actions">
            <button
              onClick={() => {
                if (pending) {
                  setLog("Do not Add a new task while this Wait is active");
                  return;
                }
                setCounter((c) => c + 1);
                setLog("Add(1): registered worker");
              }}
            >
              Add(1)
            </button>
            <button
              onClick={() => {
                if (counter === 0) {
                  setLog("Done would panic: negative counter");
                  return;
                }
                setCounter((c) => c - 1);
                setLog("Done decrements counter");
              }}
            >
              Done()
            </button>
            <button
              onClick={() => {
                setPending(true);
                setLog(counter ? "Wait blocks" : "Wait returns");
              }}
            >
              Wait()
            </button>
          </div>
        </>
      ) : kind === "mutex" ? (
        <>
          <h3>Exclusive lock</h3>
          <div className="node">
            Balance {balance} · Lock {lock ? "owned by worker " + lock : "free"}
          </div>
          <div className="worker-grid">
            {[1, 2].map((n) => (
              <div className="node" key={n}>
                Worker {n}
                <div className="actions">
                  <button
                    onClick={() => {
                      if (lock) {
                        setLog("Worker " + n + " would block: lock held");
                        return;
                      }
                      setLock(n);
                      setLog("Worker " + n + " acquired lock");
                    }}
                  >
                    Lock
                  </button>
                  <button
                    disabled={lock !== n}
                    onClick={() => {
                      setBalance((b) => b + 10);
                      setLog("Critical section updated balance");
                    }}
                  >
                    Add 10
                  </button>
                  <button
                    disabled={lock !== n}
                    onClick={() => {
                      setLock(0);
                      setLog("Released lock");
                    }}
                  >
                    Unlock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <h3>Atomic transfer</h3>
          <div className="worker-grid">
            <div className="node">
              Account A<br />
              <b>{balance}</b>
            </div>
            <div className="node">
              Account B<br />
              <b>{other}</b>
            </div>
          </div>
          <p>
            {pending
              ? "Transaction staged: transfer 25 cents (not yet committed)"
              : "No pending transaction"}
          </p>
          <div className="actions">
            <button
              disabled={pending || balance < 25}
              onClick={() => {
                setPending(true);
                setLog("BEGIN; stage debit and credit");
              }}
            >
              Begin transfer
            </button>
            <button
              disabled={!pending}
              onClick={() => {
                setBalance((b) => b - 25);
                setOther((b) => b + 25);
                setPending(false);
                setLog("COMMIT: both balances changed");
              }}
            >
              Commit
            </button>
            <button
              disabled={!pending}
              onClick={() => {
                setPending(false);
                setLog("ROLLBACK: committed state unchanged");
              }}
            >
              Rollback
            </button>
          </div>
        </>
      )}
      <button onClick={reset}>Reset simulation</button>
      <div className="logs" aria-live="polite">
        {log}
      </div>
    </div>
  );
}
