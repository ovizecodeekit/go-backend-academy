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
import ExecutionDiagram from "./ExecutionDiagram";
import { scenarios } from "../lib/scenarios";
import { topicLessonIds } from "../lib/topic-map";
import { cancellationProgram, deepDives } from "../lib/deep-dive";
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
  ["about", "About"],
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
  ["Pointers", "p := &account\n(*p).Balance += 100"],
  ["Mutex", "mu.Lock()\ndefer mu.Unlock()"],
  [
    "SQL transaction",
    "tx, err := db.BeginTx(ctx, nil)\nif err != nil { return err }\ndefer tx.Rollback()\nreturn tx.Commit()",
  ],
  ["HTTP", 'mux.HandleFunc("GET /accounts/{id}", handler)\nctx := r.Context()'],
  [
    "Variables and constants",
    "var balance int64\nconst fee int64 = 25\namount := int64(100)",
  ],
  [
    "Slices and maps",
    's := []int64{100,200}\ns = append(s,300)\nm := make(map[string]int64)\nv, ok := m["a"]',
  ],
  [
    "Struct methods",
    "type Account struct { Balance int64 }\nfunc (a *Account) Deposit(n int64) { a.Balance += n }",
  ],
  [
    "Interfaces",
    "type Reader interface { Get(context.Context,string)(Account,error) }",
  ],
  [
    "Generics",
    "func First[T any](s []T)(T,bool){\n    if len(s)==0 { var zero T; return zero,false }\n    return s[0],true\n}",
  ],
  [
    "Defer and cleanup",
    "resource, err := open()\nif err != nil { return err }\ndefer resource.Close()",
  ],
  [
    "Context-aware send",
    "select {\ncase results <- result:\ncase <-ctx.Done(): return ctx.Err()\n}",
  ],
  [
    "Ticker",
    "ticker := time.NewTicker(500*time.Millisecond)\ndefer ticker.Stop()\nselect {case <-ticker.C: case <-ctx.Done():}",
  ],
  [
    "JSON input",
    "r.Body = http.MaxBytesReader(w,r.Body,4096)\ndec := json.NewDecoder(r.Body)\ndec.DisallowUnknownFields()",
  ],
  [
    "SQL placeholders",
    'err := db.QueryRowContext(ctx,"SELECT balance_cents FROM accounts WHERE id=$1",id).Scan(&balance)',
  ],
  [
    "Testing",
    "go test -race ./...\ngo test -cover ./...\ngo test -bench=. -benchmem",
  ],
  [
    "Structured logging",
    'slog.Info("request completed","route","/accounts/{id}","status",200)',
  ],
  [
    "Build and containers",
    "GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -o bank ./cmd/api\ndocker compose up --build",
  ],
  [
    "Event delivery",
    "Commit ledger + outbox → relay stable ID → consumer durable dedup → acknowledge",
  ],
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
        <span>EXAMPLE · SNIPPET</span>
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
            <span className="line-number" aria-hidden="true">
              {i + 1}
            </span>
            <code>
              {line
                .split(
                  /("(?:[^"\\]|\\.)*"|\/\/.*|\b(?:func|package|import|type|struct|interface|var|const|if|else|for|range|return|go|defer|select|case|default|break|continue|nil|true|false|chan|switch)\b)/g,
                )
                .map((token, j) => (
                  <span
                    key={j}
                    className={
                      token.startsWith("//")
                        ? "tok-comment"
                        : token.startsWith('\"')
                          ? "tok-string"
                          : /^(func|package|import|type|struct|interface|var|const|if|else|for|range|return|go|defer|select|case|default|break|continue|nil|true|false|chan|switch)$/.test(
                                token,
                              )
                            ? "tok-keyword"
                            : ""
                    }
                  >
                    {token}
                  </span>
                ))}
            </code>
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
                aria-pressed={selected === i}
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
                {selected === question.answer
                  ? "Correct. "
                  : "Not quite. Correct answer: " +
                    question.options[question.answer] +
                    ". "}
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
      if (e.key === "Escape") {
        setSearch("");
        setMobile(false);
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  const go = (p: string) => {
    setPath(p);
    window.history.pushState(null, "", "/" + p);
    setMobile(false);
    setSearch("");
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() =>
      document.getElementById("main-content")?.focus({ preventScroll: true }),
    );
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
  const sceneId = lesson
    ? (
        {
          pointers: "pointers",
          interfaces: "interface-values",
          goroutines: "waitgroup",
          mutex: "mutex",
          "atomic-once": "mutex",
          db: "transaction",
          isolation: "transaction",
          "context-workers": "pool",
          workers: "pool",
          "result-cancel": "pool",
          "producer-cancel": "pool",
          select: "select",
          context: "context",
          "job-cancel": "context",
          channels: "channel",
          buffering: "channel",
          closing: "channel",
          deadlocks: "channel",
        } as Record<string, string>
      )[lesson.id] || scenarios.find((s) => s.lesson === lesson.id)?.id
    : undefined;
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
        attempts: [
          ...p.attempts,
          { id, score, at: new Date().toISOString() },
        ].slice(-200),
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
      search
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((term) =>
          (
            l.title +
            " " +
            l.goal +
            " " +
            l.explanation +
            " " +
            l.id +
            " " +
            deepDives[l.id].walkthrough +
            " " +
            deepDives[l.id].verification
          )
            .toLowerCase()
            .includes(term),
        ),
    )
    .sort(
      (a, b) =>
        Number(b.title.toLowerCase().includes(search.toLowerCase())) -
        Number(a.title.toLowerCase().includes(search.toLowerCase())),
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
  const eligible = loaded && done === lessons.length && progress.capstone;
  const [cheatQuery, setCheatQuery] = useState("");
  const [jump, setJump] = useState("");
  useEffect(() => {
    const title =
      lesson?.title || nav.find(([p]) => p === section)?.[1] || "Curriculum";
    document.title = path
      ? title + " | Go Backend Academy"
      : "Go Backend Academy";
  }, [path, lesson, section]);
  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header>
        <button
          className="mobile-menu"
          onClick={() => setMobile((x) => !x)}
          aria-label="Toggle navigation"
          aria-expanded={mobile}
          aria-controls="course-navigation"
        >
          ☰
        </button>
        <button className="brand" onClick={() => go("")}>
          <span className="logo" aria-hidden="true">
            ›_
          </span>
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
      <nav
        id="course-navigation"
        aria-label="Course navigation"
        className={mobile ? "sidebar visible" : "sidebar"}
      >
        <div className="side-label">LEARN</div>
        {nav.map(([p, t]) => (
          <a
            key={p}
            href={"/" + p}
            className={section === p ? "nav-link current" : "nav-link"}
            aria-current={section === p ? "page" : undefined}
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                go(p);
              }
            }}
          >
            {t}
          </a>
        ))}
        <div className="side-label">CURRICULUM</div>
        {phases.map((p, i) => (
          <details key={p.title} open={!!lesson && p.ids.includes(lesson.id)}>
            <summary>
              {String(i + 1).padStart(2, "0")} · {p.title}
            </summary>
            {p.ids.map((id) => (
              <a
                key={id}
                href={"/learn/" + id}
                className={
                  "lesson-link " + (lesson?.id === id ? "current" : "")
                }
                onClick={(e) => {
                  if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    open(id);
                  }
                }}
                aria-current={lesson?.id === id ? "page" : undefined}
              >
                <span aria-hidden="true">
                  {completed(progress.lessons[id]) ? "✓" : "○"}
                </span>
                {lessons.find((l) => l.id === id)?.title}
              </a>
            ))}
            <button
              className="lesson-link muted"
              onClick={() => go("learn/phase-" + (i + 1))}
            >
              View phase outline
            </button>
          </details>
        ))}
      </nav>
      <main
        id="main-content"
        tabIndex={-1}
        className={lesson ? "main lesson-main" : "main"}
      >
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
                <button
                  onClick={bookmark}
                  aria-pressed={progress.bookmarks.includes(lesson.id)}
                >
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
                {lesson.explanation.split(/\n\n/).map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
                <p className="muted snippet-note">
                  Examples may be fragments, commands, schemas or annotated
                  sketches. Add their imports and surrounding context when
                  practicing locally.
                </p>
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
              <section id="execution-diagram">
                <h2>Visual execution diagram</h2>
                <ExecutionDiagram lesson={lesson} />
              </section>
              <section id="deep-dive">
                <h2>Worked example and deeper explanation</h2>
                <p>{deepDives[lesson.id].walkthrough}</p>
                {lesson.id === "job-cancel" && (
                  <>
                    <h3>Complete Go program (run locally)</h3>
                    <p>
                      Create main.go with the code below. Run go run main.go for
                      the two-second deadline, or go run main.go -timeout=5s for
                      a successful four-second operation.
                    </p>
                    <Code code={cancellationProgram} />
                    <h3>Expected behavior</h3>
                    <ul>
                      <li>At startup, Processing: TXN-101 appears.</li>
                      <li>
                        With the default deadline, Error: context deadline
                        exceeded normally appears around two seconds later.
                      </li>
                      <li>
                        With a five-second deadline, Transaction completed:
                        TXN-101 normally appears after four seconds.
                      </li>
                      <li>
                        When processTransaction returns, its timer is stopped,
                        and main's deferred cancel releases the context's
                        resources.
                      </li>
                    </ul>
                    <p className="muted">
                      Timing is approximate and the transaction is simulated. No
                      money is moved.
                    </p>
                  </>
                )}
              </section>
              {sceneId && (
                <section id="simulation">
                  <h2>Visual lab</h2>
                  <VisualLab key={lesson.id} initial={sceneId} />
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
                <div className="practice-check">
                  <h3>Verify your understanding</h3>
                  <p>{deepDives[lesson.id].verification}</p>
                  <p className="muted">
                    For tasks involving Go, SQL or services, run the checks in
                    your own local environment. The browser draft does not
                    execute code.
                  </p>
                </div>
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
            <aside className="toc" aria-label="On this page">
              <div className="side-label">ON THIS PAGE</div>
              {[
                "concept",
                "flow",
                "execution-diagram",
                "deep-dive",
                "simulation",
                "comparison",
                "exercise",
                "quiz",
                "recap",
              ]
                .filter((s) => s !== "simulation" || !!sceneId)
                .map((s) => (
                  <a key={s} href={"#" + s}>
                    {s === "deep-dive"
                      ? "Worked example"
                      : s === "execution-diagram"
                        ? "Execution diagram"
                        : s}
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
              Ten phases. {lessons.length} lesson units with a direct learning
              destination for every roadmap topic.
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
                    <summary>Topics covered by this phase</summary>
                    <ul>
                      {p.topics.map((t, j) => (
                        <li key={t}>
                          <a
                            href={"/learn/" + topicLessonIds[i][j]}
                            onClick={(e) => {
                              if (
                                !e.ctrlKey &&
                                !e.metaKey &&
                                !e.shiftKey &&
                                !e.altKey
                              ) {
                                e.preventDefault();
                                open(topicLessonIds[i][j]);
                              }
                            }}
                          >
                            {t}
                          </a>
                        </li>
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
            <div className="panel">
              <h2>Continue from prior study</h2>
              <p>
                Choose any lesson to resume where you left off in another course
                or conversation. No completion or quiz score is marked
                automatically.
              </p>
              <label htmlFor="jump-lesson">Jump to a lesson</label>
              <select
                id="jump-lesson"
                value={jump}
                onChange={(e) => setJump(e.target.value)}
              >
                <option value="">Choose a lesson</option>
                {phases.map((p) => (
                  <optgroup key={p.title} label={p.title}>
                    {p.ids.map((id) => (
                      <option key={id} value={id}>
                        {lessons.find((l) => l.id === id)?.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="actions">
                <button disabled={!jump} onClick={() => open(jump)}>
                  Open selected lesson
                </button>
              </div>
            </div>
            <h2>Quiz history</h2>
            <div className="panel">
              <p>
                {progress.attempts.length} recent attempts ·{" "}
                {progress.attempts.length
                  ? Math.round(
                      (progress.attempts.reduce((n, a) => n + a.score, 0) /
                        progress.attempts.length /
                        3) *
                        100,
                    )
                  : 0}
                % average
              </p>
              {progress.attempts
                .slice(-8)
                .reverse()
                .map((a, i) => (
                  <div className="attempt-row" key={a.at + i}>
                    <span>
                      {lessons.find((l) => l.id === a.id)?.title || a.id}
                    </span>
                    <b>{a.score}/3</b>
                  </div>
                ))}
            </div>
            <h2>Saved lessons</h2>
            {progress.bookmarks.length ? (
              progress.bookmarks
                .filter((id) => lessons.some((l) => l.id === id))
                .map((id) => (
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
              Explore Go memory, synchronization, channels, cancellation and
              transactions without executing arbitrary Go code.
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
            <div className="panel">
              <h2>Runnable Go reference</h2>
              <p>
                Run the in-memory mode first, then the PostgreSQL-backed API
                with transactional transfers, password registration, short-lived
                signed JWTs, rotating refresh sessions, and a durable outbox
                relay with an idempotent event consumer.
              </p>
              <a
                className="primary-link"
                href="https://github.com/ovizecodeekit/go-backend-academy/tree/main/project/bank"
                target="_blank"
                rel="noreferrer"
              >
                Open capstone source and run instructions
              </a>
              <p className="muted">
                The persistent mode is a local teaching environment. It includes
                a local signed-token identity service and at-least-once HTTP or
                RabbitMQ delivery, not an audited production identity platform.
              </p>
              <Code
                code={
                  "cd project/bank\ngo test -race ./...\nDEMO_TOKEN=local-demo go run ./cmd/api"
                }
              />
            </div>
            <div className="panel">
              <h2>Persistent local stack</h2>
              <p>
                Start PostgreSQL, the API, outbox relay, and event consumer
                using Docker Compose. Configure random development secrets
                first. The API is bound to localhost.
              </p>
              <Code
                code={
                  "export JWT_SECRET=$(openssl rand -hex 32)\nexport EVENT_TOKEN=$(openssl rand -hex 32)\ndocker compose up --build"
                }
              />
              <h3>Optional real message broker</h3>
              <Code
                code={
                  "docker compose -f compose.yaml -f compose.rabbit.yaml up --build"
                }
              />
              <a href="https://github.com/ovizecodeekit/go-backend-academy/tree/main/project/bank#persistent-mode">
                Follow registration, transfer and delivery examples
              </a>
            </div>
            {milestones.map((t, i) => (
              <details key={t} className="panel milestone">
                <summary>
                  {i + 1}. {t}
                </summary>
                <p>{milestoneDetails[i]}</p>
                <p className="muted">
                  See the runnable reference, local Compose setup and extension
                  requirements in the capstone guide.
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
                      <p>
                        <strong>Correct answer:</strong>{" "}
                        {l.quiz[i].options[l.quiz[i].answer]}
                      </p>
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
            <input
              aria-label="Search cheatsheet"
              placeholder="Filter reference snippets"
              value={cheatQuery}
              onChange={(e) => setCheatQuery(e.target.value)}
            />
            {cheats
              .filter(([t, c]) =>
                (t + " " + c).toLowerCase().includes(cheatQuery.toLowerCase()),
              )
              .map(([t, c]) => (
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
                {eligible
                  ? "You're eligible for the self-reported curriculum completion certificate."
                  : "Complete all published lessons and the capstone self-assessment to unlock the certificate."}
              </div>
              <label>
                Name{" "}
                <input
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Learner name"
                />
              </label>
              <button
                className="primary"
                disabled={!eligible || !name.trim()}
                onClick={async () => {
                  try {
                    const { jsPDF } = await import("jspdf");
                    const pdf = new jsPDF({
                      orientation: "landscape",
                      unit: "mm",
                      format: "a4",
                    });
                    pdf.setFillColor(249, 250, 252);
                    pdf.rect(0, 0, 297, 210, "F");
                    pdf.setDrawColor(180, 155, 97);
                    pdf.setLineWidth(1);
                    pdf.rect(12, 12, 273, 186);
                    pdf.setTextColor(8, 126, 150);
                    pdf.setFontSize(16);
                    pdf.text("GO BACKEND ACADEMY", 148.5, 38, {
                      align: "center",
                    });
                    pdf.setTextColor(20, 35, 49);
                    pdf.setFontSize(27);
                    pdf.text("Certificate of Completion", 148.5, 64, {
                      align: "center",
                    });
                    pdf.setFontSize(13);
                    pdf.text("Presented to", 148.5, 83, { align: "center" });
                    pdf.setFontSize(24);
                    pdf.text(
                      pdf.splitTextToSize(name.trim(), 235),
                      148.5,
                      100,
                      { align: "center" },
                    );
                    pdf.setFontSize(13);
                    pdf.text(
                      "Completed all " +
                        lessons.length +
                        " published learning units and capstone self-assessment.",
                      148.5,
                      132,
                      { align: "center" },
                    );
                    pdf.text(
                      new Date().toLocaleDateString("en-GB"),
                      148.5,
                      148,
                      { align: "center" },
                    );
                    pdf.setFontSize(10);
                    pdf.text(
                      "Self-reported educational completion - non-accredited",
                      148.5,
                      176,
                      { align: "center" },
                    );
                    pdf.save("go-backend-academy-certificate.pdf");
                  } catch {
                    setMessage("PDF generation failed. Try again.");
                  }
                }}
              >
                Download certificate PDF
              </button>
              <div className="certificate">
                <div className="eyebrow">GO BACKEND ACADEMY</div>
                <h2>Certificate of Completion</h2>
                <p>Presented to</p>
                <h2>{name || "Learner name"}</h2>
                <p>
                  {done} of {lessons.length} units completed · Capstone{" "}
                  {progress.capstone ? "complete" : "pending"}
                </p>
                <p>Self-reported · Non-accredited</p>
              </div>
            </div>
          </>
        ) : section === "about" ? (
          <>
            <h1>About Go Backend Academy</h1>
            <p className="lede">
              An independent, free curriculum for developers learning Go and
              practical backend engineering.
            </p>
            <div className="panel">
              <h2>Learning methodology</h2>
              <p>
                Read one concept at a time, explore a conceptual simulation,
                attempt an exercise, compare the reference solution, and
                complete a knowledge check. All lessons are unlocked.
              </p>
              <h2>Scope</h2>
              <p>
                Examples are educational and may be snippets. Simulations model
                specified behavior and do not execute Go. The reference bank is
                not a real financial system. Completion certificates are
                self-reported and non-accredited.
              </p>
              <a
                href="https://github.com/ovizecodeekit/go-backend-academy"
                target="_blank"
                rel="noreferrer"
              >
                Open source repository
              </a>
            </div>
          </>
        ) : section === "settings" ? (
          <>
            <h1>Settings</h1>
            <div className="panel">
              <h2>Local progress</h2>
              <p>
                Progress is stored on this browser only. Export backups before
                clearing site data. Exercise draft text remains in this browser
                and is not included in the progress JSON.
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
                <strong>{8 + scenarios.length}</strong>
              </div>
            </div>
            <h2>Explore the learning path</h2>
            <p className="muted">
              {pending} roadmap topics, each with a direct learning destination.
              Learn at your own pace.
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
