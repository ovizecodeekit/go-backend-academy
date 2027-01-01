export type SceneStep = {
  line: string;
  state: Record<string, string>;
  why: string;
};
export type Scenario = {
  id: string;
  title: string;
  lesson: string;
  steps: SceneStep[];
};
const s = (
  line: string,
  state: Record<string, string>,
  why: string,
): SceneStep => ({ line, state, why });
export const scenarios: Scenario[] = [
  {
    id: "variables",
    title: "Variables and memory",
    lesson: "types",
    steps: [
      s(
        "var balance int64",
        { balance: "0", amount: "—" },
        "Zero initialization is automatic.",
      ),
      s(
        "amount := int64(500)",
        { balance: "0", amount: "500" },
        "The new variable has its own value.",
      ),
      s(
        "balance = amount",
        { balance: "500", amount: "500" },
        "Assignment copies an integer value.",
      ),
      s(
        "amount += 100",
        { balance: "500", amount: "600" },
        "Changing the source does not change the copied integer.",
      ),
    ],
  },
  {
    id: "structs",
    title: "Struct copies",
    lesson: "interfaces",
    steps: [
      s(
        "a := Account{Balance:100}",
        { a: "100", b: "—" },
        "The struct owns its balance field.",
      ),
      s("b := a", { a: "100", b: "100" }, "Struct assignment copies fields."),
      s(
        "b.Balance += 25",
        { a: "100", b: "125" },
        "The copied scalar field is independent.",
      ),
      s(
        "a.Balance -= 20",
        { a: "80", b: "125" },
        "Scalar changes affect only the selected struct. Reference fields can still share storage.",
      ),
    ],
  },
  {
    id: "slices",
    title: "Slice length and capacity",
    lesson: "collections",
    steps: [
      s(
        "a := make([]int, 2, 3)",
        { "a len/cap": "2/3", "backing array A": "[0, 0, 0]", b: "—" },
        "The slice sees two elements of a three-slot backing array.",
      ),
      s(
        "a[0] = 10; b := a[:1]",
        {
          "a len/cap": "2/3",
          "backing array A": "[10, 0, 0]",
          b: "[10] len 1 cap 3",
        },
        "Reslicing shares the backing array.",
      ),
      s(
        "a = append(a, 20)",
        { "a len/cap": "3/3", "backing array A": "[10, 0, 20]", b: "[10]" },
        "Capacity is sufficient, so append reuses storage.",
      ),
      s(
        "a = append(a, 30)",
        {
          "a len/cap": "4 / at least 4",
          "backing array A": "[10, 0, 20]",
          "new array": "[10, 0, 20, 30, …]",
          b: "[10] on A",
        },
        "Capacity is exceeded; a new array is allocated. Exact growth is implementation-dependent.",
      ),
    ],
  },
  {
    id: "maps",
    title: "Map lookup and deletion",
    lesson: "collections",
    steps: [
      s(
        "m := map[string]int{} ",
        { map: "{}", "value / ok": "—" },
        "The map is initialized.",
      ),
      s(
        'm["a"] = 0',
        { map: "a: 0", "value / ok": "—" },
        "Zero is a valid stored value.",
      ),
      s(
        'v, ok := m["a"]',
        { map: "a: 0", "value / ok": "0 / true" },
        "The comma-ok flag distinguishes presence.",
      ),
      s(
        'delete(m, "a")',
        { map: "{}", "value / ok": "0 / true (prior lookup)" },
        "Delete removes the key, not the earlier local values.",
      ),
      s(
        'v, ok = m["a"]',
        { map: "{}", "value / ok": "0 / false" },
        "Missing keys return the zero value and false.",
      ),
    ],
  },
  {
    id: "interface-values",
    title: "Interface dynamic values",
    lesson: "interfaces",
    steps: [
      s(
        "var err error",
        {
          "dynamic type": "none",
          "dynamic value": "none",
          "err == nil": "true",
        },
        "A nil interface has neither a dynamic type nor value.",
      ),
      s(
        "var e *LimitError",
        { "dynamic type": "none", e: "nil", "err == nil": "true" },
        "e is a typed nil pointer.",
      ),
      s(
        "err = e",
        {
          "dynamic type": "*LimitError",
          "dynamic value": "nil pointer",
          "err == nil": "false",
        },
        "The interface carries a concrete dynamic type.",
      ),
      s(
        "err = nil",
        {
          "dynamic type": "none",
          "dynamic value": "none",
          "err == nil": "true",
        },
        "Explicit nil clears the interface.",
      ),
    ],
  },
  {
    id: "error-chain",
    title: "Error wrapping",
    lesson: "error-types",
    steps: [
      s(
        'root := errors.New("insufficient funds")',
        { root: "sentinel", wrapped: "—" },
        "A stable sentinel can be recognized by identity.",
      ),
      s(
        'err := fmt.Errorf("withdraw: %w", root)',
        { root: "sentinel", wrapped: "withdraw → root" },
        "%w creates an error chain.",
      ),
      s(
        "errors.Is(err, root)",
        { wrapped: "withdraw → root", "Is result": "true" },
        "Is traverses supported wrappers.",
      ),
      s(
        'err = fmt.Errorf("withdraw: %v", root)',
        { wrapped: "message only", "Is result": "false" },
        "%v copies the message but not error identity.",
      ),
    ],
  },
  {
    id: "defer-stack",
    title: "Defer stack",
    lesson: "defer",
    steps: [
      s(
        'defer fmt.Println("first")',
        { registered: "first", output: "—" },
        "Register cleanup; do not execute yet.",
      ),
      s(
        'defer fmt.Println("second")',
        { registered: "first, second", output: "—" },
        "Last registered is on top.",
      ),
      s(
        'fmt.Println("body")',
        { registered: "first, second", output: "body" },
        "Normal execution continues.",
      ),
      s(
        "return",
        { registered: "none", output: "body, second, first" },
        "Deferred calls execute last-in-first-out.",
      ),
    ],
  },
  {
    id: "panic-recover",
    title: "Panic and recover",
    lesson: "defer",
    steps: [
      s(
        "defer func(){ recover() }()",
        { stack: "main → work", state: "running" },
        "An outer function registers a recovery boundary.",
      ),
      s(
        'panic("unexpected")',
        { stack: "main → work", state: "panicking" },
        "The current goroutine stops normal execution.",
      ),
      s(
        "work deferred cleanup",
        { stack: "main", state: "unwinding" },
        "Deferred calls run as the stack unwinds.",
      ),
      s(
        "recover()",
        { stack: "main", state: "recovered" },
        "A direct recover in a deferred function stops panic propagation; the recovering function returns.",
      ),
    ],
  },
  {
    id: "scheduler",
    title: "Goroutine scheduling",
    lesson: "scheduler",
    steps: [
      s(
        "go workerA(); go workerB()",
        { "run queue": "A, B", "logical processor P": "available" },
        "Both goroutines are eligible to run.",
      ),
      s(
        "scheduler selects A",
        { "run queue": "B", P: "A executing" },
        "This is one possible schedule, not a runtime trace.",
      ),
      s(
        "A waits on channel",
        { "run queue": "B", P: "available", A: "blocked" },
        "A blocked goroutine can yield the processor.",
      ),
      s(
        "B runs and sends",
        { "run queue": "A", P: "B executing", A: "runnable" },
        "Communication makes A eligible again.",
      ),
      s(
        "A resumes",
        { "run queue": "none", P: "A executing" },
        "Exact order is scheduler-dependent.",
      ),
    ],
  },
  {
    id: "race",
    title: "Data race interleaving",
    lesson: "scheduler",
    steps: [
      s(
        "balance := 100",
        { "shared balance": "100", "A local": "—", "B local": "—" },
        "Two workers will increment without locking.",
      ),
      s(
        "A reads balance",
        { "shared balance": "100", "A local": "100", "B local": "—" },
        "A begins read-modify-write.",
      ),
      s(
        "B reads balance",
        { "shared balance": "100", "A local": "100", "B local": "100" },
        "B sees the same stale value.",
      ),
      s(
        "A writes 110",
        { "shared balance": "110", "A local": "110", "B local": "100" },
        "A increment completes.",
      ),
      s(
        "B writes 110",
        {
          "shared balance": "110",
          "expected with synchronization": "120",
          "B local": "110",
        },
        "One increment is lost. Unsynchronized conflicting accesses are a race.",
      ),
    ],
  },
  {
    id: "pipeline",
    title: "Fan-out and fan-in pipeline",
    lesson: "pipelines",
    steps: [
      s(
        "producer sends J1,J2,J3",
        {
          jobs: "J1 J2 J3",
          "worker A": "waiting",
          "worker B": "waiting",
          results: "—",
        },
        "Bounded queue accepts jobs.",
      ),
      s(
        "A <- J1; B <- J2",
        { jobs: "J3", "worker A": "J1", "worker B": "J2", results: "—" },
        "Fan-out distributes work.",
      ),
      s(
        "B completes J2",
        { jobs: "J3", "worker A": "J1", "worker B": "free", results: "J2" },
        "Completion order can differ from input.",
      ),
      s(
        "B receives J3; A completes J1",
        {
          jobs: "empty",
          "worker A": "free",
          "worker B": "J3",
          results: "J2 J1",
        },
        "Fan-in collects both producers.",
      ),
      s(
        "B completes; coordinator closes results",
        {
          jobs: "closed",
          "worker A": "done",
          "worker B": "done",
          results: "J2 J1 J3 → closed",
        },
        "Close the shared result only after all senders finish.",
      ),
    ],
  },
  {
    id: "http-lifecycle",
    title: "HTTP request propagation",
    lesson: "routing",
    steps: [
      s(
        "GET /accounts/A",
        { handler: "request received", service: "idle", repository: "idle" },
        "The server establishes a request context.",
      ),
      s(
        "ctx := r.Context()",
        { handler: "ctx", service: "idle", repository: "idle" },
        "Do not replace it with Background.",
      ),
      s(
        "service.Get(ctx, A)",
        { handler: "waiting", service: "validating", repository: "idle" },
        "Context and identity travel through service.",
      ),
      s(
        "repo.Get(ctx, A)",
        { handler: "waiting", service: "waiting", repository: "querying" },
        "The driver can observe cancellation.",
      ),
      s(
        "response JSON",
        { handler: "200 JSON", service: "returned", repository: "returned" },
        "Headers and status precede body.",
      ),
    ],
  },
  {
    id: "connection-pool",
    title: "Connection pool",
    lesson: "sql-crud",
    steps: [
      s(
        "db.SetMaxOpenConns(2)",
        { "connection 1": "idle", "connection 2": "idle", pending: "0" },
        "Pool permits up to two active connections.",
      ),
      s(
        "Query A",
        { "connection 1": "A in use", "connection 2": "idle", pending: "0" },
        "Acquire one connection.",
      ),
      s(
        "Query B",
        {
          "connection 1": "A in use",
          "connection 2": "B in use",
          pending: "0",
        },
        "Pool has no free connection.",
      ),
      s(
        "Query C",
        {
          "connection 1": "A in use",
          "connection 2": "B in use",
          pending: "C waiting",
        },
        "C waits, subject to its context.",
      ),
      s(
        "A closes rows",
        {
          "connection 1": "C in use",
          "connection 2": "B in use",
          pending: "0",
        },
        "Returning resources enables queued work.",
      ),
    ],
  },
  {
    id: "rate-limit",
    title: "Token bucket rate limiting",
    lesson: "api-protection",
    steps: [
      s(
        "capacity = 3; refill = 1/s",
        { tokens: "3", accepted: "0", rejected: "0" },
        "Illustrative bucket starts full.",
      ),
      s(
        "3 requests arrive",
        { tokens: "0", accepted: "3", rejected: "0" },
        "Each request consumes one token.",
      ),
      s(
        "4th request arrives",
        { tokens: "0", accepted: "3", rejected: "1 (429)" },
        "No token available; reject.",
      ),
      s(
        "One second passes",
        { tokens: "1", accepted: "3", rejected: "1" },
        "Refill adds one token.",
      ),
      s(
        "Next request",
        { tokens: "0", accepted: "4", rejected: "1" },
        "A new token permits another request.",
      ),
    ],
  },
  {
    id: "cache",
    title: "Cache-aside and TTL",
    lesson: "redis-cache",
    steps: [
      s(
        "GET public metadata",
        { cache: "empty", database: "version 1", result: "miss" },
        "A cache miss requires authoritative read.",
      ),
      s(
        "SET key value EX 60",
        {
          cache: "version 1 · TTL 60s",
          database: "version 1",
          result: "version 1",
        },
        "Store bounded cached result.",
      ),
      s(
        "GET key",
        { cache: "version 1 · valid", database: "version 1", result: "hit" },
        "No database read needed.",
      ),
      s(
        "database update",
        {
          cache: "version 1 · stale",
          database: "version 2",
          result: "potential stale hit",
        },
        "Write invalidation matters.",
      ),
      s(
        "DEL key; next GET",
        { cache: "version 2", database: "version 2", result: "miss → refresh" },
        "Invalidate stale value and reload; do not use cache for authoritative balance.",
      ),
    ],
  },
  {
    id: "cancellation-tree",
    title: "Context cancellation propagation",
    lesson: "propagation",
    steps: [
      s(
        "parent := context.WithCancel(root)",
        { parent: "active", "child A": "—", "child B": "—" },
        "Independent root parent.",
      ),
      s(
        "A := context.WithTimeout(parent, 5s)",
        { parent: "active", "child A": "deadline 5s", "child B": "—" },
        "Child inherits parent cancellation.",
      ),
      s(
        "B := context.WithCancel(parent)",
        { parent: "active", "child A": "active", "child B": "active" },
        "Both share parent lifetime.",
      ),
      s(
        "cancelB()",
        { parent: "active", "child A": "active", "child B": "cancelled" },
        "Child cancellation does not travel upward.",
      ),
      s(
        "cancelParent()",
        { parent: "cancelled", "child A": "cancelled", "child B": "cancelled" },
        "Both descendants receive cancellation.",
      ),
    ],
  },
];
