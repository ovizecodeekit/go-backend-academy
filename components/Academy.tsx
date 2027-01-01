"use client";
import { useEffect, useState } from "react";
import { lessons, phases, Lesson } from "../lib/curriculum";
import {
  blank,
  completed,
  emptyRecord,
  parseProgress,
  Progress,
  RecordProgress,
} from "../lib/progress";
import VisualLab from "./VisualLab";
const nav = [
  ["", "Overview"],
  ["dashboard", "Dashboard"],
  ["learn", "Curriculum"],
  ["lab", "Visual Lab"],
  ["project", "Bank Account"],
  ["revision", "Revision Center"],
  ["cheatsheet", "Cheatsheet"],
  ["certificate", "Certificate"],
  ["settings", "Settings"],
];
const milestones = [
  "Core account domain",
  "Errors and unit tests",
  "Concurrent processing",
  "REST API",
  "PostgreSQL persistence",
  "Authentication and authorization",
  "Production architecture",
  "Integration testing",
  "Deployment",
  "Event-driven capstone",
];
const milestoneDetails = [
  "Create Account with ID and integer cents; validate positive deposits and withdrawals. Test insufficient funds.",
  "Define sentinel errors and a small repository interface. Write table-driven tests for balance invariants.",
  "Protect shared state with synchronization; coordinate worker pools and cancellable jobs.",
  "Expose account reads and validated transaction endpoints using net/http and JSON.",
  "Store balances and ledger entries atomically in PostgreSQL. Use migrations and transactional transfers.",
  "Verify identity; enforce account ownership on every protected endpoint.",
  "Add dependency injection, logging, caches only where safe, and graceful shutdown.",
  "Test concurrent withdrawals, error paths, authorization, and integration with a real test database.",
  "Build container and CI pipeline; configure environment and readiness checks.",
  "Use durable event IDs, transactional outbox and idempotent consumers. Document limitations.",
];
const cheats = [
  [
    "Go commands",
    "go mod init example/bank\ngo run .\ngo test ./...\ngo test -race ./...\ngo build ./...",
  ],
  [
    "Errors",
    'if err != nil { return fmt.Errorf("save: %w",err) }\nerrors.Is(err, ErrFunds)',
  ],
  [
    "Channels",
    "ch := make(chan string, 3)\nch <- message\nmsg, ok := <-ch\nclose(ch)",
  ],
  [
    "Context",
    "ctx, cancel := context.WithTimeout(parent, 2*time.Second)\ndefer cancel()",
  ],
  ["WaitGroup", "wg.Add(1)\ngo func(){ defer wg.Done(); work() }()\nwg.Wait()"],
  ["HTTP", 'mux.HandleFunc("GET /accounts/{id}", handler)\nctx := r.Context()'],
];
function safeDraft(id: string) {
  try {
    return localStorage.getItem("gba:draft:" + id) || "";
  } catch {
    return "";
  }
}
function Code({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="code">
      <div className="code-header">
        <span>GO · EXAMPLE</span>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        {code.split("\n").map((line, i) => (
          <div key={i}>
            <span className="line-number">{i + 1}</span>
            <code>{line}</code>
          </div>
        ))}
      </pre>
    </div>
  );
}
function Quiz({
  lesson,
  onFinish,
  revision = false,
}: {
  lesson: Lesson;
  onFinish: (score: number, wrong: number[]) => void;
  revision?: boolean;
}) {
  const [index, setIndex] = useState(0),
    [selected, setSelected] = useState(-1),
    [answers, setAnswers] = useState<number[]>([]),
    [done, setDone] = useState(false);
  const question = lesson.quiz[index],
    submitted = answers.length > index;
  const score = answers.reduce(
    (s, a, i) => s + (a === lesson.quiz[i].answer ? 1 : 0),
    0,
  );
  return (
    <div className="panel quiz">
      {done ? (
        <>
          <div className="eyebrow">Knowledge check complete</div>
          <h3>
            {score}/3 correct · {score >= 2 ? "Passed" : "Revision recommended"}
          </h3>
          <button
            onClick={() => {
              setIndex(0);
              setSelected(-1);
              setAnswers([]);
              setDone(false);
            }}
          >
            Try again
          </button>
        </>
      ) : (
        <>
          <div className="eyebrow">
            {revision ? "Revision" : "Knowledge check"} · Question {index + 1}{" "}
            of 3
          </div>
          <h3>{question.prompt}</h3>
          <div className="choices">
            {question.options.map((o, i) => (
              <button
                key={i}
                disabled={submitted}
                className={
                  (selected === i ? "selected " : "") +
                  (submitted && i === question.answer
                    ? "correct"
                    : submitted && selected === i
                      ? "incorrect"
                      : "")
                }
                onClick={() => setSelected(i)}
              >
                {String.fromCharCode(65 + i)}. {o}
              </button>
            ))}
          </div>
          {submitted ? (
            <>
              <p
                role="status"
                className={selected === question.answer ? "success" : "warning"}
              >
                {selected === question.answer ? "Correct. " : "Not quite. "}
                {question.explanation}
              </p>
              <button
                className="primary"
                onClick={() => {
                  if (index === 2) {
                    setDone(true);
                    onFinish(
                      score,
                      answers.flatMap((a, i) =>
                        a === lesson.quiz[i].answer ? [] : [i],
                      ),
                    );
                  } else {
                    setIndex(index + 1);
                    setSelected(-1);
                  }
                }}
              >
                {index === 2 ? "Finish quiz" : "Next question"}
              </button>
            </>
          ) : (
            <button
              className="primary"
              disabled={selected < 0}
              onClick={() => setAnswers((a) => [...a, selected])}
            >
              Submit answer
            </button>
          )}
        </>
      )}
    </div>
  );
}
export default function Academy({
  initialPath = "",
}: {
  initialPath?: string;
}) {
  const [path, setPath] = useState(initialPath),
    [progress, setProgress] = useState<Progress>(blank),
    [loaded, setLoaded] = useState(false),
    [theme, setTheme] = useState("system"),
    [search, setSearch] = useState(""),
    [mobile, setMobile] = useState(false),
    [name, setName] = useState(""),
    [message, setMessage] = useState(""),
    [revision, setRevision] = useState("");
  useEffect(() => {
    try {
      const s = localStorage.getItem("gba:progress:v1");
      if (s) setProgress(parseProgress(s));
      setTheme(localStorage.getItem("gba:theme") || "system");
    } catch {}
    setLoaded(true);
    const pop = () => setPath(location.pathname.slice(1));
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem("gba:progress:v1", JSON.stringify(progress));
        localStorage.setItem("gba:theme", theme);
      } catch {
        setMessage(
          "Local storage unavailable; export progress before leaving.",
        );
      }
    }
  }, [progress, loaded, theme]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document
          .querySelector<HTMLInputElement>('input[aria-label="Search lessons"]')
          ?.focus();
      }
      if (e.key === "Escape") setSearch("");
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  const go = (p: string) => {
    setPath(p);
    window.history.pushState(null, "", "/" + p);
    setMobile(false);
    setSearch("");
    window.scrollTo(0, 0);
  };
  const lesson = path.startsWith("learn/")
    ? lessons.find((l) => l.id === path.split("/").at(-1))
    : undefined;
  useEffect(() => {
    if (loaded && lesson)
      setProgress((p) =>
        p.current === lesson.id ? p : { ...p, current: lesson.id },
      );
  }, [loaded, lesson]);
  const record = lesson
    ? progress.lessons[lesson.id] || emptyRecord()
    : emptyRecord();
  const update = (id: string, patch: Partial<RecordProgress>) =>
    setProgress((p) => ({
      ...p,
      lessons: {
        ...p.lessons,
        [id]: { ...(p.lessons[id] || emptyRecord()), ...patch },
      },
    }));
  const finish = (id: string, score: number, wrong: number[]) =>
    setProgress((p) => {
      const r = p.lessons[id] || emptyRecord();
      return {
        ...p,
        lessons: {
          ...p.lessons,
          [id]: { ...r, best: Math.max(r.best, score), wrong },
        },
      };
    });
  const open = (id: string) => {
    setProgress((p) => ({ ...p, current: id }));
    go("learn/" + id);
  };
  const done = lessons.filter((l) => completed(progress.lessons[l.id])).length,
    percent = Math.round((done / lessons.length) * 100);
  const mistakes = lessons.filter((l) => progress.lessons[l.id]?.wrong.length);
  const pending = phases.reduce((n, p) => n + p.topics.length, 0);
  const matches = lessons
    .filter((l) =>
      (l.title + " " + l.explanation)
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .slice(0, 8);
  const bookmark = () => {
    if (lesson)
      setProgress((p) => ({
        ...p,
        bookmarks: p.bookmarks.includes(lesson.id)
          ? p.bookmarks.filter((x) => x !== lesson.id)
          : [...p.bookmarks, lesson.id],
      }));
  };
  const exportData = () => {
    const a = document.createElement("a");
    const u = URL.createObjectURL(
      new Blob([JSON.stringify(progress, null, 2)], {
        type: "application/json",
      }),
    );
    a.href = u;
    a.download = "gba-progress.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  const [section] = path.split("/");
  const upNext = lessons.find((l) => l.id === progress.current) || lessons[0];
  const fullCourseReady = false; // Content coverage must be reviewed before full curriculum certification.
  return (
    <div className="shell">
      <header>
        <button
          className="mobile-menu"
          onClick={() => setMobile((x) => !x)}
          aria-label="Toggle navigation"
        >
          ☰
        </button>
        <button className="brand" onClick={() => go("")}>
          <span className="logo">›_</span>
          <b>
            Go Backend <em>Academy</em>
          </b>
        </button>
        <div className="searchbox">
          <input
            aria-label="Search lessons"
            placeholder="Search lessons..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <div className="search-results">
              {matches.length ? (
                matches.map((l) => (
                  <button key={l.id} onClick={() => open(l.id)}>
                    {l.title}
                  </button>
                ))
              ) : (
                <p>No published lesson matches.</p>
              )}
            </div>
          )}
        </div>
        <select
          aria-label="Color theme"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </header>
      <aside className={mobile ? "sidebar visible" : "sidebar"}>
        <div className="side-label">LEARN</div>
        {nav.map(([p, t]) => (
          <button
            key={p}
            className={section === p ? "nav-link current" : "nav-link"}
            onClick={() => go(p)}
          >
            {t}
          </button>
        ))}
        <div className="side-label">CURRICULUM</div>
        {phases.map((p, i) => (
          <details key={p.title} open={!!lesson && p.ids.includes(lesson.id)}>
            <summary>
              {String(i + 1).padStart(2, "0")} · {p.title}
            </summary>
            {p.ids.map((id) => (
              <button
                key={id}
                className={
                  "lesson-link " + (lesson?.id === id ? "current" : "")
                }
                onClick={() => open(id)}
              >
                <span>{completed(progress.lessons[id]) ? "✓" : "○"}</span>
                {lessons.find((l) => l.id === id)?.title}
              </button>
            ))}
            <button
              className="lesson-link muted"
              onClick={() => go("learn/phase-" + (i + 1))}
            >
              View phase outline
            </button>
          </details>
        ))}
      </aside>
      <main className={lesson ? "main lesson-main" : "main"}>
        {message && (
          <div className="notice" role="status">
            {message}
            <button onClick={() => setMessage("")}>Dismiss</button>
          </div>
        )}
        {lesson ? (
          <>
            <div className="article">
              <div className="breadcrumb">
                Curriculum /{" "}
                {phases.find((p) => p.ids.includes(lesson.id))?.title}
              </div>
              <div className="lesson-heading">
                <h1>{lesson.title}</h1>
                <button onClick={bookmark}>
                  {progress.bookmarks.includes(lesson.id)
                    ? "★ Saved"
                    : "☆ Save"}
                </button>
              </div>
              <p className="lede">{lesson.goal}</p>
              <div className="status">
                {completed(record)
                  ? "Completed"
                  : record.read
                    ? "Studied"
                    : "Lesson in progress"}
              </div>
              <section id="concept">
                <h2>Concept</h2>
                <p>{lesson.explanation}</p>
                <Code code={lesson.code} />
              </section>
              <section id="flow">
                <h2>Execution flow</h2>
                <ol className="flow">
                  {lesson.flow.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </section>
              {[
                "channels",
                "buffering",
                "closing",
                "deadlocks",
                "select",
                "context",
                "context-workers",
                "job-cancel",
                "workers",
                "propagation",
              ].includes(lesson.id) && (
                <section id="simulation">
                  <h2>Visual lab</h2>
                  <VisualLab
                    key={lesson.id}
                    initial={
                      lesson.id === "select"
                        ? "select"
                        : lesson.id.includes("context") ||
                            lesson.id === "job-cancel" ||
                            lesson.id === "propagation"
                          ? "context"
                          : lesson.id === "workers"
                            ? "pool"
                            : "channel"
                    }
                  />
                </section>
              )}
              <section id="comparison">
                <h2>JavaScript / Node.js comparison</h2>
                <p>{lesson.comparison}</p>
                <div className="warning-box">
                  <b>Common mistake</b>
                  <p>{lesson.mistake}</p>
                </div>
              </section>
              <section id="exercise">
                <h2>Practical exercise</h2>
                <p>{lesson.exercise}</p>
                <textarea
                  key={lesson.id + ":" + loaded}
                  placeholder="Write your solution here (not executed)..."
                  aria-label="Exercise draft"
                  defaultValue={loaded ? safeDraft(lesson.id) : ""}
                  onChange={(e) => {
                    try {
                      localStorage.setItem(
                        "gba:draft:" + lesson.id,
                        e.target.value,
                      );
                    } catch {}
                  }}
                />
                <details className="solution">
                  <summary>Reveal reference solution</summary>
                  <Code code={lesson.solution} />
                </details>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={record.exercise}
                    onChange={(e) =>
                      update(lesson.id, { exercise: e.target.checked })
                    }
                  />
                  I compared my solution with the reference and completed this
                  exercise.
                </label>
              </section>
              <section id="quiz">
                <h2>Knowledge check</h2>
                <Quiz
                  key={lesson.id}
                  lesson={lesson}
                  onFinish={(s, w) => finish(lesson.id, s, w)}
                />
              </section>
              <section id="recap">
                <h2>Recap</h2>
                <p>
                  {lesson.goal} {lesson.mistake}
                </p>
                <a href={lesson.reference} target="_blank" rel="noreferrer">
                  Reference documentation
                </a>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={record.read}
                    onChange={(e) =>
                      update(lesson.id, { read: e.target.checked })
                    }
                  />
                  Mark lesson as studied
                </label>
                <p className="muted">
                  Complete study and exercise, then score at least 2/3 to
                  complete this lesson.
                </p>
              </section>
              <div className="lesson-nav">
                <button
                  disabled={lessons.indexOf(lesson) === 0}
                  onClick={() => open(lessons[lessons.indexOf(lesson) - 1].id)}
                >
                  Previous lesson
                </button>
                <button
                  className="primary"
                  disabled={lessons.indexOf(lesson) === lessons.length - 1}
                  onClick={() => open(lessons[lessons.indexOf(lesson) + 1].id)}
                >
                  Next lesson
                </button>
              </div>
            </div>
            <aside className="toc">
              <div className="side-label">ON THIS PAGE</div>
              {[
                "concept",
                "flow",
                "simulation",
                "comparison",
                "exercise",
                "quiz",
                "recap",
              ]
                .filter(
                  (s) =>
                    s !== "simulation" ||
                    [
                      "channels",
                      "buffering",
                      "closing",
                      "deadlocks",
                      "select",
                      "context",
                      "context-workers",
                      "job-cancel",
                      "workers",
                      "propagation",
                    ].includes(lesson.id),
                )
                .map((s) => (
                  <a key={s} href={"#" + s}>
                    {s}
                  </a>
                ))}
            </aside>
          </>
        ) : section === "learn" ? (
          <>
            <div className="eyebrow">CURRICULUM</div>
            <h1>
              {path.match(/phase-(\d+)/)
                ? phases[Number(path.match(/phase-(\d+)/)?.[1]) - 1]?.title ||
                  "Course roadmap"
                : "Your path to Go backend engineering"}
            </h1>
            <p className="lede">
              Ten phases. {lessons.length} published lesson units. The remaining
              topics are explicitly marked as planned.
            </p>
            {phases.map((p, i) =>
              path.includes("phase-") &&
              path !== "learn/phase-" + (i + 1) ? null : (
                <div key={p.title} className="phase panel">
                  <div className="phase-head">
                    <span className="number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h2>{p.title}</h2>
                      <p className="muted">
                        {p.ids.length} published units · {p.topics.length}{" "}
                        roadmap topics
                      </p>
                    </div>
                  </div>
                  <div className="phase-lessons">
                    {p.ids.map((id) => (
                      <button key={id} onClick={() => open(id)}>
                        <span>
                          {completed(progress.lessons[id]) ? "✓" : "○"}
                        </span>
                        {lessons.find((l) => l.id === id)?.title}
                        <small>Published</small>
                      </button>
                    ))}
                  </div>
                  <details>
                    <summary>
                      Full topic outline (coverage under development)
                    </summary>
                    <ul>
                      {p.topics.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              ),
            )}
          </>
        ) : section === "dashboard" ? (
          <>
            <div className="eyebrow">YOUR LEARNING</div>
            <h1>Dashboard</h1>
            <div className="stats">
              <div className="panel">
                <span>Published progress</span>
                <strong>{percent}%</strong>
              </div>
              <div className="panel">
                <span>Completed lessons</span>
                <strong>
                  {done}/{lessons.length}
                </strong>
              </div>
              <div className="panel">
                <span>Needs revision</span>
                <strong>{mistakes.length}</strong>
              </div>
            </div>
            <div className="panel">
              <h2>Continue learning</h2>
              <p>{upNext.title}</p>
              <div className="track">
                <div style={{ width: percent + "%" }} />
              </div>
              <button className="primary" onClick={() => open(upNext.id)}>
                Resume lesson
              </button>
            </div>
            <h2>Saved lessons</h2>
            {progress.bookmarks.length ? (
              progress.bookmarks.map((id) => (
                <button className="tile" key={id} onClick={() => open(id)}>
                  {lessons.find((l) => l.id === id)?.title || id}
                </button>
              ))
            ) : (
              <p className="muted">No bookmarks yet.</p>
            )}
          </>
        ) : section === "lab" ? (
          <>
            <div className="eyebrow">INTERACTIVE VISUALIZATIONS</div>
            <h1>Visual Lab</h1>
            <p className="lede">
              Explore channel behavior, worker lifecycles, cancellation and
              select without executing arbitrary Go code.
            </p>
            <VisualLab />
          </>
        ) : section === "project" ? (
          <>
            <h1>Bank Account project</h1>
            <p className="lede">
              A progressive educational backend, not a system for real financial
              transactions.
            </p>
            {milestones.map((t, i) => (
              <details key={t} className="panel milestone">
                <summary>
                  {i + 1}. {t}
                </summary>
                <p>{milestoneDetails[i]}</p>
                <p className="muted">
                  Milestone outline; complete source implementation and
                  automated checks are not yet published.
                </p>
              </details>
            ))}
            <label className="check">
              <input
                type="checkbox"
                checked={progress.capstone}
                onChange={(e) =>
                  setProgress((p) => ({ ...p, capstone: e.target.checked }))
                }
              />
              I completed my own capstone self-assessment.
            </label>
          </>
        ) : section === "revision" ? (
          <>
            <h1>Revision Center</h1>
            <p className="lede">
              Review mistakes from your latest quiz attempts.
            </p>
            {mistakes.length ? (
              mistakes.map((l) => (
                <div className="panel" key={l.id}>
                  <h2>{l.title}</h2>
                  {progress.lessons[l.id].wrong.map((i) => (
                    <div key={i}>
                      <b>{l.quiz[i].prompt}</b>
                      <p>{l.quiz[i].explanation}</p>
                    </div>
                  ))}
                  <button
                    onClick={() => setRevision(revision === l.id ? "" : l.id)}
                  >
                    {revision === l.id ? "Close quiz" : "Retake quiz"}
                  </button>
                  {revision === l.id && (
                    <Quiz
                      lesson={l}
                      revision
                      onFinish={(s, w) => finish(l.id, s, w)}
                    />
                  )}
                </div>
              ))
            ) : (
              <div className="panel">
                <h2>No unresolved mistakes</h2>
                <p>
                  Complete a knowledge check to start your revision notebook.
                </p>
                <button onClick={() => go("learn")}>Browse lessons</button>
              </div>
            )}
          </>
        ) : section === "cheatsheet" ? (
          <>
            <h1>Go cheatsheet</h1>
            <p className="lede">Common patterns for your banking backend.</p>
            {cheats.map(([t, c]) => (
              <div key={t}>
                <h2>{t}</h2>
                <Code code={c} />
              </div>
            ))}
          </>
        ) : section === "certificate" ? (
          <>
            <h1>Certificate of completion</h1>
            <div className="panel">
              <p>
                Course completion is self-reported and non-accredited. All
                mandatory course content must be published and completed before
                full-course eligibility.
              </p>
              <p>
                Published lesson progress: {done}/{lessons.length}
              </p>
              <p>
                Capstone self-assessment:{" "}
                {progress.capstone ? "Complete" : "Pending"}
              </p>
              <div className="warning-box">
                Full-course certificates are unavailable until the curriculum is
                fully authored and reviewed. A published-material study record
                can be printed once all current lessons are completed.
              </div>
              <label>
                Name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Learner name"
                />
              </label>
              <button
                className="primary"
                disabled={!name.trim() || done !== lessons.length}
                onClick={() => window.print()}
              >
                Print / Save study record as PDF
              </button>
              <div className="certificate">
                <div className="eyebrow">GO BACKEND ACADEMY</div>
                <h2>
                  {fullCourseReady
                    ? "Certificate of completion"
                    : "Published-material study record"}
                </h2>
                <p>Presented to</p>
                <h2>{name || "Learner name"}</h2>
                <p>
                  {done} of {lessons.length} currently published units
                  completed.
                </p>
                <p>
                  Self-reported · Non-accredited · Not a full-course certificate
                </p>
              </div>
            </div>
          </>
        ) : section === "settings" ? (
          <>
            <h1>Settings</h1>
            <div className="panel">
              <h2>Local progress</h2>
              <p>
                Progress is stored on this browser only. Export backups before
                clearing site data.
              </p>
              <div className="actions">
                <button onClick={exportData}>Export JSON</button>
                <label className="file-button">
                  Import JSON
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        const p = parseProgress(await f.text());
                        if (
                          confirm(
                            "Replace current progress with imported data?",
                          )
                        ) {
                          setProgress(p);
                          setMessage("Progress imported.");
                        }
                      } catch {
                        setMessage("Invalid progress file; nothing changed.");
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  onClick={() => {
                    if (confirm("Reset all lesson progress?")) {
                      setProgress(blank());
                      setMessage("Progress reset.");
                    }
                  }}
                >
                  Reset progress
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="hero">
              <div className="eyebrow">THE OPEN GO BACKEND CURRICULUM</div>
              <h1>
                Learn Go.
                <br />
                <span>Build real backends.</span>
              </h1>
              <p className="lede">
                A practical learning path for developers, from the first line of
                Go to concurrent services, API development and production
                systems.
              </p>
              <div className="actions">
                <button className="primary" onClick={() => open(upNext.id)}>
                  Start learning
                </button>
                <button onClick={() => go("learn")}>Explore curriculum</button>
              </div>
              <div className="hero-code">
                <div className="code-header">
                  bank.go <span>GO</span>
                </div>
                <pre>
                  <span className="cyan">func</span> main() {"{"}
                  <br /> ctx, cancel := context.WithTimeout(
                  <br /> context.Background(), 2*time.Second,
                  <br /> )<br /> <span className="cyan">defer</span> cancel()
                  <br /> processTransaction(ctx)
                  <br />
                  {"}"}
                </pre>
              </div>
            </div>
            <div className="stats">
              <div className="panel">
                <span>Curriculum phases</span>
                <strong>10</strong>
              </div>
              <div className="panel">
                <span>Published units</span>
                <strong>{lessons.length}</strong>
              </div>
              <div className="panel">
                <span>Visual simulations</span>
                <strong>4</strong>
              </div>
            </div>
            <h2>Explore the learning path</h2>
            <p className="muted">
              {pending} planned roadmap topics. More detailed lessons are being
              authored; browse published units now.
            </p>
            <div className="cards">
              {phases.map((p, i) => (
                <button
                  className="phase-card"
                  key={p.title}
                  onClick={() => go("learn/phase-" + (i + 1))}
                >
                  <div className="eyebrow">
                    PHASE {String(i + 1).padStart(2, "0")}
                  </div>
                  <h3>{p.title}</h3>
                  <span>{p.ids.length} published units</span>
                </button>
              ))}
            </div>
            <h2>Learn by doing</h2>
            <div className="cards">
              <button className="phase-card" onClick={() => go("lab")}>
                <h3>Visual Lab</h3>
                <p>Explore goroutines, channels and cancellation in motion.</p>
              </button>
              <button className="phase-card" onClick={() => go("project")}>
                <h3>Bank Account capstone</h3>
                <p>
                  Follow an evolving backend project from domain to deployment.
                </p>
              </button>
            </div>
          </>
        )}
        <footer>
          Go Backend Academy · Open educational project · Simulations, not live
          Go execution.
        </footer>
      </main>
    </div>
  );
}
