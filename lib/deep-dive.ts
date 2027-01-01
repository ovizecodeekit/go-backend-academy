/**
 * Independent lesson-specific worked cases and verification tasks.
 * Preserve IDs so existing learner progress remains compatible.
 */
export type DeepDive = { walkthrough: string; verification: string };
const entries: Record<string, [string, string]> = {
  // Phase 1 — Fundamentals
  "go-introduction": [
    "Imagine the bank runs on a Linux server: the compiler builds the main package and dependencies into a native executable for Linux and its CPU architecture. Starting that executable does not require Node or a Go compiler on the target. The runtime still supplies garbage collection, scheduling and stack growth. For a web API, the standard library can listen on a socket, parse requests and concurrently handle connections.",
    "Build and start a tiny command twice, once with go run and once with go build followed by executing the output. Explain what the compiler checks, what the runtime does, and why neither proves that the balance calculation is correct.",
  ],
  setup: [
    "Create an empty bank directory and run go mod init example.com/bank in it. go.mod identifies the module and its Go version; main.go belongs to the command package. A package import such as example.com/bank/internal/account resolves relative to that module. The module path is not necessarily a URL you must visit during local development.",
    "Run go env GOMOD inside the directory and from a sibling directory. Check which module the tool discovers. Run go fmt ./... before go test ./...; the latter builds packages even if none has tests yet.",
  ],
  hello: [
    "The compiler checks that fmt is imported and that Println exists. Package initialization runs before main. Println writes its arguments followed by a newline to standard output and returns a byte count and error; the example intentionally ignores both. When main returns, the command exits, even if other goroutines remain alive.",
    "Predict the exact output after adding a second Println. Then intentionally import an unused package and run go build: the compiler rejects it. Remove that import and confirm a successful build.",
  ],
  "variables-constants": [
    "In a transaction, var balance int64 starts at 0. Adding 500 changes the existing variable; amount := int64(100) creates an int64 local. A typed fee constant of 25 makes the resulting balance 375. An inner block with balance := int64(10) would create a different variable, not replace the outer balance.",
    "Print the outer balance before and after an inner block using :=, then change the inner statement to =. Verify the difference and explain why a constant cannot be initialized from a runtime account lookup.",
  ],
  types: [
    "Represent 19.99 as 1999 integer cents rather than float64. int64 supports a fixed range; int has platform-dependent width, so it is a poor choice for persistent monetary fields. Convert between named types and underlying numeric types explicitly when required. A string contains bytes; len counts bytes, not necessarily Unicode characters.",
    "Compare len and a range loop for a name containing Bengali characters. Try assigning an int to an int64 variable without conversion, then fix the type mismatch. Test the amount boundary using math.MaxInt64 before addition.",
  ],
  operators: [
    "Integer arithmetic truncates division toward zero: splitting 101 cents into three equal integer shares produces 33 each with a remainder of 2. Assign the remainder deliberately instead of silently losing cents. Go does not coerce strings to numbers; parse and validate incoming amounts. The && operator short-circuits, allowing a nil guard before a dereference.",
    "Write a split function and predict the shares for 100 and 101 cents. Assert that the shares sum to the original total and reject a zero divisor. Try a nil pointer guard in both operand orders to see why order matters.",
  ],
  control: [
    "A withdrawal first checks amount > 0, then amount <= balance. If either condition fails, return before changing balance. A switch can classify deposit and withdrawal strings without fallthrough unless written explicitly. A loop over a batch should define whether invalid items stop the whole batch or are skipped; that is a business choice.",
    "Trace invalid, exact-balance and over-balance requests. Confirm that only a valid withdrawal changes state. In a loop, compare continue with return for an invalid item.",
  ],
  loops: [
    "Use range over a transaction slice when the position and value are useful. Modifying the loop variable does not modify a slice of value structs; write to transactions[i] for that. Range over a map does not promise stable key order, so sort keys before printing a deterministic statement. A for loop with no condition runs until a break or return.",
    "Sum deposits while skipping rejected transactions. Test an empty slice and a mixture of valid and invalid transactions. Print a map twice without relying on the output order, then sort the keys.",
  ],
  functions: [
    "Separate validation from mutation: validateAmount(cents) returns an error, while Deposit mutates only after validation. Every call has its own parameters and local variables. Go passes values, including pointer values; a pointer argument can still identify shared state. A return exits the current function, not its caller.",
    "Extract a balance calculation into a pure function. Call it with an invalid amount and verify the caller's balance remains unchanged. Introduce an inner variable named err and identify which err gets returned.",
  ],
  "return-values": [
    "A repository lookup returning (Account, error) lets callers separate success from failure. For a missing account, return Account{} with a meaningful error; callers must not assume the zero value is a valid record. Named return variables can be modified by deferred closures before return, but explicit return expressions make ordinary control flow easier to inspect.",
    "Test found and not-found results and deliberately ignore the error to observe the ambiguity. Rewrite a named-return helper with explicit returns; compare its output, including a deferred function that observes the result.",
  ],
  collections: [
    "An array of three balances has a fixed length in its type. A slice is a descriptor containing a backing-array reference, length and capacity; appending may allocate a different array. A map efficiently associates account IDs with records; missing keys produce zero values. A nil slice can be appended to, but assigning into a nil map panics.",
    "Create a nil slice, append two accounts and inspect len and cap. Create a nil map and explain why reading works but writing does not. Make the map before inserting and use comma-ok for lookup.",
  ],
  "map-lookup": [
    "Suppose the accounts map contains A with balance zero. Looking up B yields a zero Account too, so comparing the balance cannot distinguish a missing record from an empty account. Use account, ok := accounts[id]. For map[string]Account, modifying the returned account updates a copy; assign it back when appropriate.",
    "Insert A with zero balance, look up A and B and compare ok. Change a value struct returned by a lookup and inspect the original; then write it back. Never assume map iteration order is sorted.",
  ],
  structs: [
    "Define Account with ID and BalanceCents, then initialize with named fields to keep construction readable if fields are added. Its zero value has an empty ID and a zero balance, which may not be valid domain state. JSON tags control encoding names, not field validation or access control. Keep invariants in constructors and methods.",
    "Marshal a sample account with exported and unexported fields and inspect the JSON. Construct an account with no ID and verify your validation rejects it. Copy an Account and mutate its scalar balance to verify independence.",
  ],
  pointers: [
    "If a balance starts at 100, a value receiver copies the struct into its parameter and changes the copy. A pointer receiver receives a copy of the address, so its write is visible to the caller. Go can implicitly take the address of an addressable value for a pointer-method call; that does not change the method set of the value type.",
    "Implement value and pointer receiver versions on separate types and compare balances after depositing 50. Test a nil receiver if your method promises to tolerate it; otherwise reject nil before calling. A pointer is not a synchronization mechanism.",
  ],
  "method-receivers": [
    "An Account with Deposit defined on *Account exposes that method through an addressable variable a, but Account may not implement an interface requiring Deposit; *Account does. Keep receivers consistent when a type contains mutable state or a mutex, since copying such a value can break invariants. A value receiver still copies reference-like fields shallowly.",
    "Add compile-time assertions var _ Depositor = (*Account)(nil) and try the value form. Explain why addressable direct calls work even when interface assignment fails. Compare a scalar field mutation with a shared slice element mutation.",
  ],
  interfaces: [
    "A service can depend on a narrow AccountReader interface rather than a concrete SQL repository. A fake and PostgreSQL implementation can satisfy it implicitly as long as method signatures match exactly. An interface contains a dynamic type and value; storing a typed nil pointer produces a non-nil interface, which can surprise callers.",
    "Return a nil *AccountRepository as an interface and inspect comparison with nil. Correct the error path to return an actual nil interface. Write a compile-time implementation assertion for the real repository.",
  ],
  // Phase 2 — Professional Go Foundations
  errors: [
    "The balance check returns ErrFunds when a withdrawal exceeds available money. The service adds account or operation context with fmt.Errorf and %w, then the HTTP layer uses errors.Is to map that category to its public response. Keep the internal context for diagnostics but do not expose raw database errors to clients.",
    "Wrap ErrFunds twice and confirm errors.Is still succeeds. Replace one %w with %v and see where the chain is lost. Test a different error that happens to have identical text.",
  ],
  "error-types": [
    "A ValidationError can carry the field and a safe reason in addition to its Error string. A service wraps it with operation context rather than flattening it. At the HTTP boundary, var target *ValidationError followed by errors.As(err, &target) can find the concrete error through wrappers. errors.Join can represent several independent failures.",
    "Return and wrap a pointer to a custom error, then extract the field through errors.As. Test a different error type and a joined error. Use errors.Is for identity and errors.As for type or interface matching.",
  ],
  wrapping: [
    "A repository may return sql.ErrNoRows, and the service can translate it to the domain ErrAccountNotFound. When preserving the cause is useful, %w exposes the wrapped identity as part of the error contract. errors.Unwrap follows one single-error wrapper; prefer errors.Is or errors.As for queries across joined chains.",
    "Build a wrap chain containing a sentinel and a custom error. Confirm the correct predicate is true and a similar text-only error is false. Decide which internal implementation details the service should deliberately hide.",
  ],
  defer: [
    "After opening a file or beginning a transaction, register cleanup immediately when acquisition succeeds. Deferred calls are registered as execution reaches them; their arguments are evaluated then, and they run last-in-first-out when the surrounding function returns. defer tx.Rollback() is a useful safety net after BeginTx; a successful Commit ends the transaction.",
    "Use three deferred prints and predict their order. Compare defer fmt.Println(x) with defer func(){ fmt.Println(x) }() after changing x. Verify a transaction error path still invokes rollback.",
  ],
  "panic-recover": [
    "A panic stops ordinary execution of that goroutine and unwinds its deferred calls. A recover call directly inside a deferred function can stop the panic; a recover call through a normal helper is not equivalent. An HTTP boundary can log an unexpected panic and return a generic 500 if headers have not been written. Never use recover to mask invalid withdrawal inputs.",
    "Write a small function with a deferred recovery and a panicking helper. Predict which lines execute after panic and in the caller. Try a normal error return instead and compare control flow. Recovering in another goroutine cannot catch its panic.",
  ],
  "package-imports": [
    "Put business rules in internal/account and HTTP handling in internal/httpapi; main wires them together. Each directory has its own package scope. An import cycle between account and HTTP suggests that the domain depends on transport details. Move shared contracts to the consumer or inward-facing package; do not solve it by putting all files in main.",
    "Split a tiny Account type and main command into two packages and build. Deliberately cause a cycle, inspect the error and remove the dependency direction that should not exist. Verify external code cannot import a restricted internal package.",
  ],
  exports: [
    "BalanceCents is exported because its initial Unicode letter is uppercase; balanceCents is package-private. Exporting fields allows callers to bypass validation, while methods such as Deposit can enforce invariants. An exported field is also usually eligible for JSON encoding; a tag does not make an unexported field publicly accessible.",
    "Create an account package with a private balance, exported constructor and Balance method. From another package attempt direct mutation and confirm it fails to compile. Test mutation through the validated method.",
  ],
  modules: [
    "go.mod records the module path, Go version and required dependency versions. go.sum records integrity hashes for downloaded module content and metadata; it is not a lockfile selecting every version. go mod tidy aligns declarations with actual package imports. A local replace may be useful for development but changes resolution for the main module.",
    "Run go list -m all, go mod tidy and go mod verify in a practice module. Record the diff after adding an imported dependency, then remove the import and tidy. Explain why committing go.mod and go.sum matters to CI.",
  ],
  mvs: [
    "If the bank directly requires library X v1.2 and another dependency requires X v1.5, minimal version selection chooses v1.5 for that module path, rather than automatically installing the newest published version. Major versions that use distinct module paths, such as /v2, are different identities. An upgrade can raise selected transitive versions.",
    "Draw the two required-version edges and predict the selected version. Use go list -m all and go mod graph to inspect a real module. Review the change before upgrading; reproducible selection does not mean a version has no bugs.",
  ],
  "private-modules": [
    "A private module path should be configured narrowly in GOPRIVATE so the Go command does not normally query the public proxy or checksum database for matching paths. Authenticate Git non-interactively with a scoped credential supplied by CI, not a token embedded in go.mod. Public dependencies should still use ordinary integrity verification.",
    "Set GOPRIVATE for a fictional organization only, inspect go env GOPRIVATE and document how CI receives credentials. Confirm logs and Git configuration never print the secret; run go mod verify and a vulnerability scanner before release.",
  ],
  "unit-tests": [
    "A deposit test creates fresh state, calls Deposit(500), checks the error and expected balance. A separate rejected-input test checks that an error is returned and the earlier balance is unchanged. Prefer deterministic state over a shared test account; use t.Helper in assertion helpers so failures identify the caller.",
    "Start with successful, zero, negative and overflow amounts. Break the positive-amount check and verify a test fails for the intended reason. Run go test ./... and restore the implementation.",
  ],
  "table-fundamentals": [
    "A table stores the input, starting balance, expected balance and expected error category for each withdrawal. t.Run names each case; construct a new Account inside each subtest so the cases do not depend on prior mutations. Checking only err != nil misses incorrect error categories and accidental writes.",
    "Add exact balance, one cent above, negative and zero cases. In each test verify the resulting balance even on failure. Run one named subtest with go test -run and confirm it is independent.",
  ],
  subtests: [
    "A parent test can run child cases with t.Run. Calling t.Parallel pauses the child until its parent finishes scheduling; shared mutable state still needs synchronization. Go 1.22+ loop-variable semantics apply according to the package language version, but explicitly passing or copying data remains useful for shared referenced values.",
    "Run several independent account tests in parallel using distinct fixtures. Then introduce a shared counter in a controlled experiment and inspect go test -race output. Use t.Cleanup for each subtest's resources.",
  ],
  coverage: [
    "Statement coverage reports which instrumented statements were executed, not whether assertions cover all business behavior. A withdrawal method can have high coverage while missing the exact-balance or arithmetic-overflow cases. A benchmark measures time and allocations under specific conditions; the race detector observes actual concurrent accesses during tests.",
    "Generate a coverage profile with go test -coverprofile=coverage.out ./... and inspect go tool cover -func=coverage.out. Add a missing boundary assertion and run the race detector separately. Do not equate a coverage percentage with correctness.",
  ],
  benchmarks: [
    "Benchmark a pure validation method with repeatable input. Avoid including expensive setup unless that cost is what you want to measure; report allocations and compare representative workloads across the same environment. For concurrent repository operations, a benchmark must preserve synchronization and meaningful workloads, not share mutable unsynchronized state.",
    "Run go test -bench=. -benchmem several times. Compare allocation count and runtime after a measured change; retain results for reproducibility. Keep unit correctness tests independent of performance measurements.",
  ],
  // Phase 3 — Intermediate Go and Concurrency
  "slice-aliasing": [
    "Suppose s contains [100, 200, 300] and view := s[:2]. Changing view[0] also changes s[0] because the backing array is shared. An append within view's capacity can overwrite s[2]; an append beyond capacity allocates new storage and may break that alias. Use slices.Clone or copy into independent storage when a repository must protect its internal data.",
    "Print length, capacity and both slices after mutation and append. Repeat with a full slice expression s[:2:2] and with slices.Clone. For pointer elements, remember cloning the slice still does not clone the objects.",
  ],
  generics: [
    "FindByID[T any] can accept map[string]*T for either Account or Transaction. The caller gets a *T and a found flag, not any followed by an unsafe type assertion. Type inference usually derives T from the map argument. GetFirst returns the zero value of T and false for an empty slice, so do not treat zero as a missing-value marker.",
    "Instantiate the helper for Account and Transaction, then test existing, absent and nil-valued keys. Explain the distinction between an absent key and a present key whose pointer is nil. Try passing a mismatched result type.",
  ],
  constraints: [
    "A generic map helper needs a comparable key constraint because map keys support equality. A constraint ~int64 includes named types whose underlying type is int64, such as Cents. A union constraint can limit arithmetic to numeric types, while a method-based constraint allows a particular behavior without requiring a specific concrete type.",
    "Instantiate a numeric helper with a named Cents type and compare ~int64 versus int64. Try a slice key with a comparable constraint and observe compilation fail. Add an overflow test because type constraints do not enforce numeric range safety.",
  ],
  goroutines: [
    "Calling go process(id) schedules work concurrently and returns immediately to the caller; it does not collect a result or wait for completion. Register workers in a WaitGroup before launching them, defer Done inside the worker, then Wait at the coordinating boundary. Returning from main stops the program rather than waiting automatically.",
    "Launch three tasks that each print their ID and wait for all of them. Repeat and compare possible output order. Remove Wait in a controlled example; explain why successful output is not guaranteed.",
  ],
  scheduler: [
    "The runtime schedules goroutines across available execution resources; many goroutines can share OS threads and blocked operations may allow others to progress. The exact interleaving is not a business contract. Two balance += 100 operations could both read the old balance before writing, causing a lost update as well as a data race.",
    "Use synchronized independent test accounts, then deliberately reproduce an unsafe shared update under go test -race. Compare a mutex-protected version. GOMAXPROCS limits simultaneous execution of Go code, not the number of goroutines.",
  ],
  channels: [
    "An unbuffered channel pairs a send with a receive. In main, create msgCh, launch the sending goroutine, and receive into msg. The send cannot complete until a corresponding receive participates. The channel carries the string value, not a reference to the goroutine; fmt.Println(msgCh) would show the channel rather than receive.",
    "Draw sender, receiver and channel before and after the rendezvous. Move the send into main before the receive, with no other goroutine, and explain the resulting deadlock. Restore the concurrent sender.",
  ],
  buffering: [
    "For capacity two, send hello and world into the queue, then receive hello to free a slot. Sending ! is now possible; the next two receives return world and ! in that order for this single sender. A buffer decouples producers and consumers temporarily, not indefinitely; full sends and empty receives still block.",
    "Predict len and cap after every operation. Add a third send before the first receive and explain why main blocks. Change capacity to three, then check what happens if a fourth send has no receiver.",
  ],
  closing: [
    "The sender closes jobs after its last send. Receivers can drain all buffered jobs even after close; after the buffer empties, receive returns the element zero value and ok=false. A range loop stops at that point. Closing does not mean the receiver processed every job; completion needs its own synchronization.",
    "Send an actual empty string, close the channel, then receive twice using comma-ok. The first empty string is valid and the second is the closed-channel zero value. Test a range reader and confirm the producer is the only closer.",
  ],
  workers: [
    "A coordinator creates a common input channel and registers a fixed number of workers. Each worker receives until close, processes the current job, then loops. Dispatch by availability means the distribution and completion order are not predetermined. To finish normally, the producer closes jobs and the coordinator waits for all worker exits.",
    "Send five numbered jobs to three workers and confirm every number appears once, regardless of ordering. Try a zero-job workload. Set WaitGroup.Add to the worker count, not job count, and verify main exits without a deadline.",
  ],
  results: [
    "Workers send results after each job. With an unbuffered results channel, a worker may wait for main to receive before taking another job. If main simultaneously sends jobs into a full queue, both sides may wait. A producer goroutine can feed jobs while main drains results; another coordinator waits for workers and closes results once no sender remains.",
    "Run with ten jobs and a buffer of one; count received results without assuming order. Observe why a naive synchronous producer plus unbuffered result sends can deadlock. Ensure no worker closes the shared result channel.",
  ],
  "result-errors": [
    "A TransactionResult carries the message and error for one job. A worker that encounters an expected failure sends an error result, then continues if that is the pool policy. A consumer branches on Err before using Message. Unlike silently dropping errors, this enables the caller to account for each job; include a job ID when multiple identical transactions can occur.",
    "Use a batch with four valid and one simulated invalid withdrawal, and assert four successes plus one error. Reduce both queue capacities to zero and ensure producer and consumer run concurrently. Add a case for a worker returning early and decide whether cancellation is needed.",
  ],
  deadlocks: [
    "A blocked send is not intrinsically a deadlock: another runnable goroutine might receive later. A deadlock occurs when the required progress cannot happen, such as main waiting for a worker that is waiting for jobs to close, while only main can close them. A main function that returns early is a different bug: outstanding goroutines stop without finishing.",
    "Draw a wait-for graph for a full jobs queue, blocked result sends and main waiting. Fix one dependency by draining results concurrently. For a range reader, close the input before waiting and verify the final message was processed.",
  ],
  select: [
    "Select evaluates its communication operands and picks one ready communication; when several are ready, you must not rely on an ordering. With a default branch and no ready case, it runs default immediately. A loop repeating such a select without blocking can waste CPU. A closed receive case stays ready, so use comma-ok and disable a drained channel by assigning nil.",
    "Create one buffered deposit and withdrawal, then choose once and inspect the remaining value. Add a loop that drains both channels without repeatedly receiving zero values. Compare select with and without default when messages may arrive later.",
  ],
  context: [
    "A parent context with a two-second timeout closes Done when its deadline is exceeded. The loop selects between that channel and a periodic ticker; ticker.Stop releases the ticker without closing ticker.C. Since the deadline and tick can be simultaneously ready, the exact last tick is nondeterministic. ctx.Err identifies canceled versus deadline exceeded.",
    "Run with a 500 ms ticker and a two-second timeout. Assert termination and the expected error category, not an exact print count. Replace the timeout with manual cancellation and compare context.Canceled.",
  ],
  propagation: [
    "The call chain is handler -> PaymentService -> repository -> database. Pass the received ctx to each step so a canceled client request or shorter service deadline reaches QueryContext or ExecContext. Creating a background context in the repository detaches it from that request. Context values should carry small request-scoped metadata, not optional business arguments.",
    "Use a fake repository that waits on ctx.Done and cancel the parent from a test. Confirm the service returns the expected error. Try a shorter child timeout and verify parent cancellation still reaches both contexts.",
  ],
  "context-workers": [
    "In the earlier exercise, two workers should be registered with wg.Add(2) before launch. The select must receive job, ok := <-jobsCh rather than print the channel in default. On normal completion, main closes jobs after the final send, then waits. If it waits first while jobs remains open, workers may stay blocked until timeout even though all jobs have finished.",
    "Run three jobs through two workers with a three-second timeout, close jobs before Wait, and confirm quick normal completion. Repeat with cancellation and an open jobs channel. Compare the logs; cancellation is not the normal mechanism for indicating end of input.",
  ],
  "job-cancel": [
    "Receiving a job in a cancellation-aware select is only the first step. A worker that then calls time.Sleep(4*time.Second) cannot notice a deadline during that sleep. Instead let processJob(ctx, job) select between ctx.Done and a timer representing work. If the deadline wins, it returns ctx.Err; if work wins, it returns success. Use context-aware database or network operations for real I/O, and explicitly check between chunks of CPU work. Never assume cancellation reverses completed side effects.",
    "Exercise A: start one four-second simulated job under a two-second timeout and compare sleep versus select. Exercise B: use a one-second job with a longer deadline and verify success. Exercise C: cancel while a job is processing, wait for both worker and producer to terminate, and use errors.Is for the cancellation category. Avoid asserting an exact timestamp or scheduler order.",
  ],
  "result-cancel": [
    "After a worker finishes computing, a plain resultsCh <- result can block indefinitely if the consumer stops. Select between the send and ctx.Done so the worker has a termination path. If both cases are ready, either may win; a global guarantee of no deliveries after cancellation requires a stronger protocol than select alone.",
    "Start a worker with an unbuffered result channel and no receiver, cancel the context, and wait for the worker to exit. Repeat with a receiver and verify normal delivery. Decide whether a dropped result needs durable storage for the real application.",
  ],
  "producer-cancel": [
    "The producer also needs an exit path when workers stop receiving. In its loop select between jobsCh <- job and ctx.Done; defer close(jobsCh) only in the producer that owns all sends. If several producers share the channel, a coordinator waits for all of them before closing. Cancellation of one goroutine is not enough if others remain blocked.",
    "Send many jobs with no receiver and cancel; assert the producer exits and the channel eventually closes. Then run with workers and no cancellation. For a multi-producer variant, test that no producer sends after the shared close.",
  ],
  mutex: [
    "A withdrawal must perform the balance check and subtraction as one critical section. Locking the check but unlocking before subtraction allows another worker to invalidate the decision. sync.RWMutex permits concurrent readers but writes need exclusive access. Never copy a mutex after first use, and avoid holding it across slow network calls.",
    "Run two simultaneous withdrawals of 80 against 100 cents: exactly one should succeed and the balance should be 20. Test with -race. Compare a simple Mutex to RWMutex only after profiling real read/write workloads.",
  ],
  "atomic-once": [
    "An atomic counter can record processed-request metrics without a mutex, but separate atomic reads and writes cannot make a multi-field transfer atomic. sync.Once executes one initialization function, even when many goroutines call Do. It is not a retry loop; if the function fails or panics, Once is still considered done.",
    "Use atomic.Int64 to count completed jobs and confirm the final value. Invoke a Once-protected setup from several goroutines and verify the setup runs once. Explain why the same atomic approach does not preserve two-account transfer invariants.",
  ],
  pipelines: [
    "A validation stage reads transactions and sends only validated ones to a processing stage. A fan-out stage runs bounded workers; fan-in merges outputs and owns final closure after forwarding goroutines finish. Each stage must either drain input or cancel upstream, and its sends must observe cancellation when downstream can stop early.",
    "Build a three-stage pipeline with an invalid item and a small buffer; verify expected outputs without assuming order. Stop consuming after the first result, cancel, and assert every stage returns instead of leaking goroutines.",
  ],
  errgroup: [
    "errgroup.WithContext ties sibling work to a derived cancellation signal: a non-nil goroutine error cancels the group context, and Wait returns the first observed non-nil error. A limit bounds concurrent active work; context-aware semaphores can make waiting for capacity cancelable. Use an independent shutdown deadline for cleanup rather than a context already canceled.",
    "Run three independent tasks, make one fail, and ensure the others cooperate with cancellation. Check that Wait returns an error and no worker remains blocked on a result. Use bounded concurrency and record the maximum active task count.",
  ],
  "sync-once": [
    "An application-wide immutable configuration may be initialized lazily on the first access. Each caller invokes once.Do(load), and after Do returns, callers observe completion of the initializer. Do not recursively call Do on the same Once from load; the call cannot complete while waiting for itself. For fallible or reloadable resources, choose a different lifecycle.",
    "Launch ten concurrent readers of a Once-initialized value and assert a single initialization. Introduce an explicit error field and observe that later callers see the same stored error, not an automatic retry.",
  ],
  "thread-safe-repositories": [
    "Protect an in-memory accounts map and its data, not just the lookup operation. If Get returns a pointer to a stored mutable account, another caller may mutate it outside the lock. Return defensive value copies or keep all mutations behind repository methods. A transfer must coordinate both accounts under the same invariant.",
    "Test concurrent Add, Get and Transfer with the race detector. Attempt to mutate a returned account and confirm repository state does not change unintentionally. Assert the total balance is conserved across successful transfers.",
  ],
  "fan-in-out": [
    "Three readers can share a jobs channel for fan-out; each receives a distinct send. To fan in independent result channels, launch one forwarder per source and have a coordinator close the combined channel only after all forwarders finish. A slow input should not prevent results from another ready input reaching the consumer.",
    "Fan out six unique IDs, merge the outputs and compare a set of IDs rather than a fixed order. Exercise an empty source and a canceled consumer. Check the combined output closes exactly once.",
  ],
  semaphores: [
    "Suppose the bank must limit external calls to five. A semaphore represents five permits; acquire before starting expensive work and release after it completes. Acquiring inside an unbounded number of newly launched goroutines may still allocate a huge waiting population. A bounded jobs queue plus fixed workers caps both active and queued work.",
    "Instrument active count under a lock or atomics and verify its maximum never exceeds the limit. Cancel while waiting for a permit, and ensure that a failed acquire is not followed by a release. Test release after an operation error.",
  ],
  backpressure: [
    "A bounded queue absorbs a temporary producer burst, but once full it must block, reject, shed or persist incoming work according to policy. Increasing capacity only delays saturation if arrival rate exceeds service rate. For HTTP, a bounded enqueue can time out and return a retryable status rather than consume unlimited memory.",
    "Model a one-job-per-second worker and a larger burst. Observe queue depth, enqueue latency and rejected jobs for two capacities. Define what happens to a transaction that cannot be accepted; never report success before durable acceptance when durability is promised.",
  ],
  "graceful-worker-shutdown": [
    "Shutdown has two phases: stop accepting new jobs, then let current work finish within a budget. Close jobs after all producers stop; drain results while workers finish. If the deadline expires, cancel in-flight work and ensure blocked sends can exit. Persist or explicitly reject work that cannot be safely abandoned.",
    "Trigger shutdown during a slow task and during an idle pool. Verify new work is refused, normal completion drains the queue, and forced cancellation exits within a reasonable bound. Avoid using time.Sleep as a substitute for waiting on actual termination.",
  ],
  // Phase 4 — HTTP and REST APIs
  "http-fundamentals": [
    "An HTTP request includes a method, target, headers and optionally a body. POST /accounts/A/deposits with JSON can request a new deposit; its response includes a status, headers and representation. A TCP connection may carry several requests, so a connection is not the same as a user session. HTTPS authenticates the server and protects data in transit.",
    "Use curl -i against a local endpoint, inspect method, Content-Type and status, and compare a GET with POST. Explain why a successful transport does not imply a successful business transaction.",
  ],
  http: [
    "Register a handler and construct an http.Server with a bounded ReadHeaderTimeout. The server invokes handlers concurrently; avoid unsynchronized shared account state. A handler sets headers before WriteHeader; writing a body implicitly selects status 200 if no status is set. Check ListenAndServe errors and distinguish normal shutdown.",
    "Run the local handler and request both known and unknown paths. Inspect the status and headers with curl -i. Send concurrent requests and verify the repository rather than the handler's local variables stores shared state.",
  ],
  "path-parameters": [
    "A server route such as GET /accounts/{id} matches account paths with a method-aware ServeMux. r.PathValue with the id parameter returns the captured segment; it is untrusted input and does not prove the account belongs to the caller. Query strings express options such as limit, not the resource identity itself.",
    "Create two accounts and request each ID, an invalid ID and a missing one. Confirm 404 for missing resources according to your policy and 405 for unsupported methods. Check ownership separately.",
  ],
  "request-lifecycle": [
    "A request enters the HTTP server, is matched by a router, passes middleware, then reaches a handler that parses input and calls service and repository. The response travels back through that stack. The handler should finish writing before returning; the ResponseWriter and request body are not safe to retain for later asynchronous writes.",
    "Attach an operation ID and log entry/exit at each layer in a local program. Force a validation error and verify repository calls are skipped. Cancel the client request and inspect how the downstream context responds.",
  ],
  "json-validation": [
    "Use a bounded request body and decode into an explicit input struct containing amount, not an entire account model. Disallow unknown fields if the API contract requires strict input, then ensure there is no second JSON value. Decode success only establishes syntax and compatible types; validate amount and ownership separately before mutation.",
    "Submit malformed JSON, unknown fields, zero and negative amounts, a valid object followed by another object, and an oversized body. Assert error responses and unchanged balance for every rejected request.",
  ],
  "request-validation": [
    "Separate parsing errors (wrong JSON types), field validation (positive amount), and domain validation (sufficient funds). Normalize only values for which your policy defines equivalence, and never silently convert a negative amount into a positive one. Put shared invariants in the service so a second transport cannot bypass them.",
    "Write table tests covering missing amount, integer overflow, zero, invalid ID and insufficient funds. Invoke the service directly with a bad amount to prove it enforces the rule even without the HTTP handler.",
  ],
  middleware: [
    "Middleware typically returns a handler that wraps next.ServeHTTP. An outer request-ID middleware runs before authentication and can record failures produced by inner handlers. Middleware that rejects authentication must return instead of invoking next. Response status recording needs care because a wrapped writer may need to preserve optional interfaces.",
    "Construct order-tracing middleware A and B around a handler; predict entry A, entry B, handler, exit B, exit A. Reject a request in B and verify the handler does not run. Test whether the response is written once.",
  ],
  "http-context": [
    "r.Context is canceled when the request ends or the client disconnects, among other conditions. Pass it through service and repository to QueryContext. A detached background job should instead have a deliberate service-lifetime context and durable job input, not retain a request context that ends as soon as the handler returns.",
    "Use a repository fake that blocks on context cancellation and test with httptest.NewRequest plus a cancelable context. Verify that the service exits and does not claim success when the operation is canceled.",
  ],
  "http-errors": [
    "Map domain error categories to consistent public codes: malformed input to 400, absent authentication to 401, insufficient authorization to 403, missing account to 404, and unexpected failures to a generic 500. A conflict may be appropriate for a business-state violation when documented. Internal logs can include a request ID and wrapped cause without exposing secrets.",
    "Build a mapping table and test wrapped domain errors. Verify Content-Type and status precede the JSON body. Inject an unexpected database failure and assert the response contains no SQL or stack trace.",
  ],
  "rest-design": [
    "Use nouns for resources: POST /accounts creates an account, GET /accounts/{id} reads it, POST /transfers requests a transfer. GET must not initiate money movement. PUT is defined as idempotent by HTTP semantics but an implementation can still violate that contract. POST retries need application-level idempotency when duplicates matter.",
    "Design endpoints for creation, listing and transfer history, including status codes and pagination. Retry a transfer with the same idempotency key and verify one logical effect. Explain why deleting an audit record is not the same as reversing a transfer.",
  ],
  "chi-router": [
    "Chi supports routing and composable middleware around standard net/http handlers. A route group can mount authenticated account endpoints without applying authentication to the health check. Extract a route parameter through the router's API, validate it and call a service independent of Chi.",
    "Create public and protected route groups in a local module. Use httptest to assert a missing credential never reaches the protected handler. Confirm the public health route still works.",
  ],
  "gin-echo": [
    "Gin and Echo supply framework-specific context objects, request binding and middleware. They reduce transport boilerplate but should not determine the domain API. Extract the underlying request context and pass it to a service using plain Go types. Binding a JSON body does not establish authorization or a valid account balance.",
    "Implement the same deposit endpoint with one router and a standard-library service. Test bad JSON, forbidden account and valid deposit. Identify which code would need changing if the router were replaced.",
  ],
  openapi: [
    "An OpenAPI contract describes paths, methods, parameter types, request bodies, responses and security schemes. The amount schema can declare an integer minimum while the service still validates runtime balance and ownership. A documented 409 response should match the real implementation, including its error shape.",
    "Describe a transfer endpoint with request and success/error schemas. Validate the specification with a compatible linter and compare examples with actual HTTP responses. Check that generated clients do not assume every response is successful.",
  ],
  "bank-rest-api": [
    "A create-account handler parses a bounded request and reads authenticated owner identity from trusted middleware. The service checks rules and calls a repository; the response returns only permitted fields. A transfer endpoint authorizes the source and atomically updates balances with a durable operation record. Repeated transfer requests need stable idempotency behavior.",
    "Follow the capstone README to start a fictional local bank. Register, log in, create two accounts, deposit, transfer and read balances; test unauthorized access and repeated idempotency keys. Never use real credentials or real funds.",
  ],
  routing: [
    "Match method and path first, derive an ID from the route, then validate and authorize. An unmatched path and a path with an unsupported method are different cases. Router choice does not change the request lifecycle or responsibility of each domain layer.",
    "Test GET /accounts/A, POST on that read-only path, and an unknown path. Assert status and whether the underlying service was called. Try the same service through a second router without rewriting its business rules.",
  ],
  // Phase 5 — Database and Persistence
  postgresql: [
    "PostgreSQL stores rows in tables and enforces constraints even when different application instances write concurrently. Model balances using bigint cents and check constraints; preserve an audit trail for transfers. The server handles database transactions and durability, while the Go pool manages client connections. PostgreSQL extensions and version-specific behavior require deliberate deployment choices.",
    "Start a disposable PostgreSQL instance, create a fictional accounts table and insert a row. Try inserting an invalid negative balance under a CHECK constraint. Verify data survives reconnecting and clean up the disposable database.",
  ],
  "relational-design": [
    "Use a primary key for accounts, a foreign key from transactions to accounts, and an explicit unique key for each business operation. A transfer may need debit and credit entries joined by a transfer ID. Avoid deriving identity from mutable display names. Constraints reinforce application validation at the persistence boundary.",
    "Sketch tables and cardinalities for owner, account and ledger entry. Attempt a duplicate ID and an orphan entry in a disposable database. Decide which invariants require constraints versus a multi-row transaction.",
  ],
  "database-sql": [
    "sql.Open returns a database handle and may not establish a connection immediately; use PingContext for readiness. QueryContext returns rows that must be closed, scanned and checked via rows.Err. QueryRowContext defers errors until Scan. Distinguish sql.ErrNoRows from unexpected failures, and use parameterized SQL.",
    "Use the capstone database to read an existing and absent account. Cancel a query context and check the error. Iterate several rows and confirm rows.Close plus rows.Err are handled on all exits.",
  ],
  "pgx-driver": [
    "pgx provides PostgreSQL-native APIs and pgxpool, while its stdlib adapter can serve database/sql consumers. Choose one style deliberately because transaction and error types differ. Acquiring from a pool is not the same as beginning a transaction; a transaction must commit or roll back on every path.",
    "Write a small query using one pgx interface and an existing disposable database. Test not-found and cancellation. Verify acquired connections are released and rows closed; do not mix sql.ErrNoRows assumptions with native pgx errors.",
  ],
  migrations: [
    "A migration is an ordered, versioned schema change. For an existing accounts table, adding a mandatory field may require an expand/backfill/contract sequence so old and new application versions can coexist. Run migration ownership in one controlled job rather than letting many instances race. Destructive rollback can lose data.",
    "Apply migrations to an empty disposable database and to a fixture representing the previous version. Verify constraints and existing rows in both. Document a backup and recovery strategy before a breaking schema change.",
  ],
  "repository-pattern": [
    "Define a consumer-owned interface such as Find(ctx,id) and Transfer(ctx,request), then implement it with PostgreSQL or an in-memory fake. Put the multi-row transfer boundary in one repository operation or explicit unit-of-work abstraction, not independent updates in unrelated calls. Translate persistence errors to meaningful domain errors.",
    "Run the same repository contract tests against memory and PostgreSQL. Assert not-found, duplicate and failed-transfer behavior. Check that callers cannot mutate repository-owned state accidentally through returned pointers.",
  ],
  crud: [
    "INSERT creates a row, SELECT retrieves it, UPDATE changes matching rows and DELETE removes rows. A WHERE clause determines which rows change; checking affected-row count or using RETURNING distinguishes missing resources. Deleting financial history is usually the wrong business model: reversal or archival preserves evidence.",
    "In a disposable table, insert two accounts and update one by ID. Confirm the second is unchanged. Test a missing-row update and a deletion blocked by a foreign key. Use parameters rather than string concatenation.",
  ],
  "prepared-statements": [
    "Place $1 and $2 where SQL values belong and pass the ID and amount as arguments. SQL syntax and user data remain distinct. A prepared statement may be reused, but parameterization does not require manually preparing every query. Column names and sort directions cannot be supplied as ordinary value parameters; allowlist those identifiers.",
    "Try an account ID containing a quote as a parameter and verify it is handled as literal data. Select from a fixed set of supported sort clauses. Confirm statement and row resources are closed when required.",
  ],
  "connection-pooling": [
    "A database/sql handle is a concurrency-safe pool, so create it once for the application. MaxOpenConns limits active and idle connections together; MaxIdleConns and connection lifetime govern reuse. If each of ten instances permits fifty database connections, the potential total is five hundred, before other users of the server.",
    "Run a tiny concurrent workload with different pool limits and inspect DB.Stats wait counts and duration. Check that transactions close promptly. Choose limits with the actual database connection budget rather than only local throughput.",
  ],
  db: [
    "BeginTx creates a transaction tied to a connection. Debit the source, credit the destination and write an operation record inside it. Defer rollback immediately; on any step failure return before commit. Only report success once Commit succeeds, noting that a connection loss around commit can leave the outcome uncertain and require idempotent reconciliation.",
    "Inject failure after debit and before credit; verify both original balances survive rollback. Test a successful transfer and total conservation. Use the same operation key to recover from a simulated uncertain response.",
  ],
  "sql-isolation": [
    "Isolation defines which concurrent effects a transaction can observe. In PostgreSQL Read Committed, each statement sees its own snapshot; Repeatable Read uses a transaction snapshot, and Serializable may reject conflicting executions to preserve serializable behavior. A read-then-write invariant still needs an appropriate locking or conditional-update strategy.",
    "Use two disposable database sessions to observe a read before and after the other commits. Repeat at a different isolation level. Simulate a concurrent update and handle retryable serialization failures by rerunning the whole transaction.",
  ],
  isolation: [
    "For a transfer A to B, lock the accounts in a deterministic ID order before reading balances for mutation. An opposite transfer B to A should take locks in the same order to reduce deadlock risk. Check source funds under lock, update both rows and commit. PostgreSQL can still report deadlocks or serialization errors; handle them as transaction-level failures.",
    "Run two concurrent opposite transfers and test that the total remains unchanged. Run concurrent withdrawals that cannot both succeed. Inspect the final balances and ensure retry logic does not repeat an already committed operation.",
  ],
  sqlc: [
    "SQLC generates typed Go code from SQL queries and a known schema. The SQL remains visible to the developer, while generated parameters and results replace handwritten Scan boilerplate. Keep schema and generated sources synchronized; an operation involving several generated calls still needs them all bound to the same transaction.",
    "Define a GetAccount query and generate code using the project's configured SQLC version. Change a column type in a disposable schema, regenerate and inspect the resulting type. Test a transaction-scoped Queries instance.",
  ],
  gorm: [
    "GORM maps Go structs and operations to SQL, reducing repetitive CRUD code. That convenience does not eliminate SQL semantics, constraints, migrations or isolation. For example, zero-valued struct fields may be omitted by some update operations; explicitly select fields or use a map when setting zero intentionally.",
    "Create a disposable model and inspect generated SQL for an update to zero. Test not-found, rollback and unique constraints. Compare its query plan to an equivalent explicit SQL statement before choosing an abstraction.",
  ],
  "pagination-filtering": [
    "An account statement sorted by created_at and id needs a deterministic tie-breaker. Offset pagination is easy but late pages can be expensive and shifting data can cause skips or repeats. A keyset cursor carries the last ordering tuple and queries subsequent rows using the same order and filters. Always bound limit.",
    "Insert records with identical timestamps and paginate by timestamp plus ID. Verify every expected row occurs once under stable data. Test invalid cursor and excessive limit; inspect how inserts affect the chosen pagination semantics.",
  ],
  "query-optimization": [
    "Start with real query shape, row counts and latency. EXPLAIN shows the planner's estimate; EXPLAIN ANALYZE executes the query and reports actual work, so use care on writes or production data. An index on owner_id and created_at can support a targeted statement query, but indexes consume storage and slow writes.",
    "Generate representative disposable data and compare plans before and after an appropriate index. Record actual rows and elapsed time rather than assuming an index is used. Retest with different filter selectivity.",
  ],
  "sql-model": [
    "A relational schema gives the bank durable account IDs, constraints and explicit relationships. Use migrations to evolve that schema, and keep transferred amounts represented in integer cents. The application may validate first for good feedback, but database constraints protect writes that arrive through other code paths.",
    "Design the accounts and transfers schema, apply it locally and attempt invalid writes. Test an upgrade with existing rows and confirm account totals and unique operation identifiers are preserved.",
  ],
  "sql-crud": [
    "Open a pool once and pass it to the repository. Use ExecContext for writes with affected-row checks; QueryRowContext plus Scan for single records; and QueryContext with rows.Close and rows.Err for lists. Prepared parameters separate values from SQL. Avoid issuing a transaction's queries via the root pool by mistake.",
    "Implement create, read and list operations with context cancellation. Test missing records and a duplicate key. Set a small pool size and verify repeated list queries release connections.",
  ],
  "query-design": [
    "Repositories hide persistence choices from the service but should preserve useful semantics such as deterministic pagination and atomic changes. SQLC provides generated typed SQL, GORM provides an ORM, and database/sql provides a lower-level adapter. Choose based on query complexity and team needs rather than assuming one is universally fastest.",
    "Implement a paginated statement query with a stable ordering and limit. Compare the SQL emitted by your chosen approach, test repeated cursor use and inspect the plan against representative data.",
  ],
  // Phase 6 — Authentication and Security
  registration: [
    "Registration validates the request, normalizes the identifier according to a documented policy, hashes the password with a suitable password-hashing function and writes the user under a uniqueness constraint. The database constraint resolves concurrent duplicate requests that a preliminary lookup cannot prevent. Return only permitted user fields and never the hash.",
    "Register two fictional users and try concurrent registration of the same identifier. Verify at most one durable identity exists, the database contains a hash rather than the password, and the API never returns password material.",
  ],
  "password-hashing": [
    "A password verifier needs a deliberately expensive password-hashing algorithm, a unique random salt and stored algorithm parameters. The salt is not secret and prevents reuse of precomputed hashes across users. Compare derived verifiers using appropriate constant-time operations. The capstone's local PBKDF2 implementation demonstrates these properties; production systems need reviewed policies and lifecycle controls.",
    "Hash the same fictional password twice and confirm different salts and verifiers. Verify correct and incorrect passwords and malformed records. Benchmark verification under realistic concurrency before choosing parameters; do not lower cost just to make a demo faster.",
  ],
  auth: [
    "Authentication establishes who the caller is; authorization determines which action that identity can perform. A valid token belonging to user B must not authorize reading user A's account. Derive the caller ID from authenticated context, not from an owner_id field supplied by the client. Treat every protected operation as requiring a fresh policy decision.",
    "Create two fictional users and two accounts. Verify each user can access their own but cannot access the other's. Test missing and invalid credentials separately from valid credentials with insufficient permission.",
  ],
  jwt: [
    "A signed JWT carries claims, not confidential encrypted storage. The verifier must restrict accepted algorithms, verify the signature and validate expiration, issuer, audience and other required claims before trusting subject. Use short-lived access tokens and avoid putting passwords or sensitive financial details inside the payload.",
    "Inspect a local token's header and payload without treating decoding as verification. Modify a claim and confirm the signature check rejects it. Test expired, wrong-audience and malformed tokens with the same verification path.",
  ],
  "refresh-tokens": [
    "Use a high-entropy refresh credential, store a digest server-side, and rotate it on successful use in one transaction. Reuse of a consumed credential may indicate theft; a policy can revoke the token family. Short-lived access tokens remain usable until expiry unless you add separate revocation checks. Concurrent rotation needs deterministic server-side handling.",
    "Log in locally, rotate once, and verify the original refresh token is rejected. Attempt reuse and check the documented family revocation behavior. Test logout and expiration without logging raw tokens.",
  ],
  "auth-middleware": [
    "Extract the credential from the intended transport, verify it, and place the authenticated identity in a request context using a private key type. On verification failure, return immediately with a generic unauthorized response. Handlers should still check resource ownership; middleware cannot infer every resource-specific policy.",
    "Wrap a spy handler and count invocations for missing, malformed, expired and valid tokens. Only the valid case should invoke it. Then test valid authentication against an account owned by a different identity.",
  ],
  rbac: [
    "Map roles to explicit allowed actions rather than scattering string checks through handlers. An administrator role may permit user support, but it need not allow arbitrary transfers. Default-deny unknown roles and evaluate ownership or other object-specific attributes alongside role permissions.",
    "Build a matrix of member, support and administrator against read-own, read-other and transfer actions. Make every unexpected role fail closed. Add a test proving a valid but inappropriate role cannot bypass ownership checks.",
  ],
  cors: [
    "CORS is a browser-enforced cross-origin response policy, not an authentication mechanism. A browser may first send an OPTIONS preflight for a cross-origin JSON request with custom headers. Allow only intended origins, methods and headers; credentialed requests require explicit compatible origins, not a wildcard.",
    "Simulate a preflight from an approved and unapproved origin and inspect response headers. Test that a direct non-browser request still requires authentication. Avoid treating a successful preflight as permission to change a balance.",
  ],
  "rate-limiting": [
    "A token bucket fills at a configurable rate up to a burst capacity. Consume a token when accepting a request and reject or delay when empty. Use separate limits for expensive authentication operations and general API traffic; multiple replicas need a shared policy if the limit is meant to be global.",
    "Use an injectable clock to test an initial burst, exhaustion and refill. Confirm a rejected request returns the documented retry information. Do not trust arbitrary forwarded IP headers without a configured trusted proxy.",
  ],
  "security-validation": [
    "Validate all untrusted boundaries: bounded body size, expected fields, valid IDs, amount ranges and allowed state transitions. Parameterized SQL blocks injection through values, and allowlisting controls dynamic query identifiers. Do not bind arbitrary user JSON directly into a persisted model with privileged fields such as role or owner.",
    "Send a request containing an extra role field, oversized body, invalid amount and another user's account ID. Confirm no unauthorized write occurs. Test maximum integer boundaries and ensure error responses contain no private values.",
  ],
  "api-security": [
    "Object-level authorization is critical: an authenticated user can change an account ID in a URL or body. Verify ownership in every resource access path, including lists and nested resources. Also bound request size and work, validate responses from downstream services, and never expose operator credentials in logs.",
    "Review create, read, transfer and list endpoints against the same two-user fixture. Test invalid identifiers, unapproved origins and excessive payloads. Record which control stops each misuse instead of relying on a single security middleware.",
  ],
  secrets: [
    "Configure the database URL and signing key through the deployment's secret mechanism. Validate that required values exist at startup and use distinct credentials per environment. Secrets embedded in source, container image layers or frontend bundles remain exposed even if the UI hides them. Rotation requires coordinating old and new credentials.",
    "Start the local service with required secrets missing and verify it fails safely. Use fictional development-only values, inspect logs for accidental output and document rotation without committing any secret to the repository.",
  ],
  idempotency: [
    "If a client loses a transfer response and retries, an idempotency key plus authenticated caller scope lets the server identify the original operation. Persist request fingerprint and outcome atomically with the financial mutation. A repeated key with altered amount or destination must be rejected rather than returning a misleading success.",
    "Submit the same fictional transfer twice and verify one effect and the same logical outcome. Repeat concurrently, then reuse the key with a different amount. Test recovery after simulated response loss.",
  ],
  passwords: [
    "The registration path validates input, creates a salted password verifier and persists identity with a unique constraint. Login loads the record and verifies the password without exposing why a particular identifier failed. Store hashes and algorithm parameters, not plaintext, and keep database and signing secrets outside source control.",
    "Exercise registration, correct login, wrong password and duplicate identity against a disposable store. Verify raw credentials never appear in logs or API output. Discuss how a future algorithm upgrade would rehash on successful login.",
  ],
  "jwt-auth": [
    "An access token authenticates requests until its short expiration; a separate refresh credential extends a session according to renewal policy. The middleware verifies signed claims before attaching identity. Rotation, logout and refresh reuse handling require durable server-side state, even if access-token validation is stateless.",
    "Follow the capstone login, refresh and logout flow. Confirm an expired access token fails, modified claims fail, and a consumed refresh token cannot be used again. Explain the remaining window of validity for an already issued token.",
  ],
  "api-protection": [
    "Use layered controls: authentication, ownership and role authorization, input validation, rate limits, safe CORS and consistent errors. Each addresses a different failure mode; for example CORS cannot stop a non-browser client and a rate limiter cannot make an unauthorized transfer legitimate. Apply limits before costly work when possible.",
    "Create a protection checklist for the transfer route and test one denied case per control. Assert the repository was not invoked on rejected requests. Test a valid authorized request after enabling each control.",
  ],
  // Phase 7 — Production Backend Architecture
  "layered-architecture": [
    "Transport parses input and writes responses; service coordinates domain rules; repository handles persistence. A deposit service should not return an HTTP status, and a repository should not read the request body. Keep amount and balance rules independent of the database or router so alternate callers preserve the same policy.",
    "Trace a deposit through three layers. Replace the SQL adapter with a fake and run the same service test. Verify a malformed HTTP request never reaches the service and a domain error maps to the correct HTTP response.",
  ],
  "clean-architecture": [
    "The core bank package defines entities and use cases without importing a database or router framework. Outward adapters implement contracts defined by those consumers. The main command composes the concrete adapters. Dependency direction is the essential property; adding folders and interfaces without clear boundaries does not by itself improve design.",
    "Draw dependency arrows for domain, service, repository, HTTP and main. Check for an outward framework import in the domain. Replace a repository adapter while leaving the core tests unchanged.",
  ],
  "dependency-injection": [
    "A constructor receives a required repository and other collaborators, so dependencies are explicit rather than looked up through globals. The HTTP entry point constructs the production repository once and injects it into the service. A test can supply a fake that returns a known error without launching PostgreSQL.",
    "Construct the service with a fake that records calls, then with a local real adapter. Verify invalid constructor arguments fail early where appropriate and service behavior is unchanged across implementations.",
  ],
  configuration: [
    "Build a typed configuration at startup from environment variables and safe defaults. Parse durations and numeric limits, reject invalid values, and require explicit secrets. Do not read environment variables repeatedly in every request. Separate static process configuration from dynamic feature flags or per-request values.",
    "Test missing required fields, malformed ports and nonpositive timeouts using an injectable lookup. Confirm the service cannot start with an invalid configuration and that diagnostics name the field without printing secret contents.",
  ],
  "structured-slog": [
    "Emit an event with named fields such as request_id, operation and duration rather than constructing unstructured concatenated strings. Log the wrapped internal error at the appropriate boundary and avoid repeatedly logging it at every layer. Never include passwords, access tokens or full sensitive transaction bodies.",
    "Capture slog JSON output in a buffer and parse it in a test. Check request correlation and error level; assert that a fictional secret is absent. Compare a normal request and a failed dependency.",
  ],
  "centralized-errors": [
    "Define a small set of domain error categories and map them centrally at the transport boundary. Preserve error identity through wrapping; use errors.Is and errors.As. Return a stable public code and safe message while internal logs keep the request ID. Do not expose storage-specific strings as public contracts.",
    "Write table tests for the mapping of not-found, invalid, conflict and unexpected errors. Wrap each one first and verify mapping still works. Confirm the unknown-error response is generic and logged with useful context.",
  ],
  redis: [
    "Redis stores fast-access data such as cache entries or rate-limit state. A TTL controls expiry, but eviction and outages may remove entries sooner. PostgreSQL remains the durable source of truth for balances in this design; never treat the presence of a cached balance as proof that a withdrawal is safe.",
    "Use a disposable Redis instance to set and read a namespaced key with expiry. Test a cache miss and an unavailable Redis instance. Define whether each use case should fail open, fall back to the database or fail closed.",
  ],
  "cache-strategies": [
    "In cache-aside, read the cache first; on a miss read the database and populate with a TTL. After a committed mutation invalidate or update affected cache entries. A racing reader may still populate stale data, so define acceptable consistency or use stronger versioning. Never authorize money movement from cached state alone.",
    "Test a miss, hit, expiry and invalidation after a deposit. Simulate concurrent read and write, then inspect the stale-data window. Verify the system can still read authoritative state with the cache unavailable.",
  ],
  "background-jobs": [
    "Persist a job before acknowledging acceptance if it must survive a process restart. Workers claim jobs with bounded concurrency, record attempts and only acknowledge after durable completion. An in-memory goroutine is suitable for disposable work but not a promised durable transfer or notification.",
    "Enqueue fictional notifications, stop a worker between receipt and acknowledgement, and restart. Confirm redelivery is safe using a stable job ID. Verify failed jobs do not retry forever and the queue has a defined saturation policy.",
  ],
  scheduling: [
    "A ticker runs on an interval relative to process lifetime; cron-style schedules represent calendar times. In a replicated service, each process may start the same scheduled task. Use a durable schedule, leader election or idempotent claiming when only one logical execution is desired. Specify timezone and overlap behavior.",
    "Use a fake clock to simulate a task that runs longer than its interval. Decide whether to skip, queue or overlap executions. Restart a scheduler and test how it handles missed work and duplicate claims.",
  ],
  retries: [
    "Retry only transient failures and only when the operation is safe to repeat or guarded by idempotency. Use bounded exponential backoff with jitter and honor cancellation or server retry guidance. A validation failure is permanent, while a temporary network failure may be retryable. A lost response can hide a successful remote mutation.",
    "Use a fake dependency that fails twice then succeeds, and measure attempts with an injected timer. Verify validation errors stop immediately and cancellation prevents further attempts. Retry a keyed operation without duplicating its effect.",
  ],
  "circuit-breakers": [
    "A closed circuit permits requests. Repeated failures can open it, causing fast failure instead of overwhelming a struggling dependency. After a cooldown, a half-open state allows limited probes; success may close the circuit again. Define thresholds and recovery policy from measured failure behavior, not arbitrary universal values.",
    "Simulate repeated failures with a controllable clock and assert transitions from closed to open to half-open. Verify no calls reach the dependency while open and concurrent probes are bounded. Record the fallback behavior.",
  ],
  "service-shutdown": [
    "A termination signal tells the service to stop accepting new HTTP work and shut down with a fresh bounded context. Background workers need their own coordinated drain or cancellation; http.Server.Shutdown does not wait for every unrelated goroutine. Close dependencies after their users stop, or they may fail in-flight operations.",
    "Start a slow handler and a worker, trigger local termination and confirm new requests stop while existing work drains within the budget. Repeat with a stuck dependency and verify forced termination follows the declared timeout policy.",
  ],
  architecture: [
    "A composition root creates config, logger, PostgreSQL repository, service and HTTP handler. Domain logic receives interfaces chosen for its needs, while concrete infrastructure remains at the boundary. Prefer narrow contracts and constructor injection over a global service locator. Integration tests verify the complete composition separately from service unit tests.",
    "Replace the production repository in a service test and inject a failure. Verify that the same service works in a test HTTP handler and does not import the database driver. Trace where resources are opened and closed.",
  ],
  "config-logging": [
    "Load validated configuration before opening dependencies. Associate request IDs with structured log events and map errors consistently. Configuration values should be typed and known at the composition root, while the logger is passed or derived as needed. Avoid treating a log entry as proof that a transaction committed.",
    "Test startup with an invalid timeout and inspect safe diagnostics. Send a request that fails in the repository and verify its public error and correlated log contain no credentials. Test successful response logging after commit.",
  ],
  "redis-cache": [
    "Choose explicit cache keys and TTLs for read-heavy account metadata. On miss read PostgreSQL; invalidate affected entries after commit. Redis failure should not silently change account balances. Consider stampede protection for expensive reads and define behavior when stale results are unacceptable.",
    "Capture hit and miss counts for repeated lookups, then perform a mutation and verify invalidation. Simulate Redis downtime and demonstrate the chosen fallback. Compare authoritative and cached values under concurrent activity.",
  ],
  "jobs-retries": [
    "A durable job includes a stable ID, attempt counter and due time. A worker reserves it, performs an idempotent operation, and acknowledges only after successful persistence. Retry transient errors with bounded backoff, park permanently failing jobs for investigation, and use a circuit breaker for sustained downstream failure.",
    "Simulate a temporary failure, permanent failure and worker crash after side effect but before acknowledgement. Verify retries are bounded and duplicate delivery does not repeat the logical operation. Trigger shutdown while a retry is pending.",
  ],
  // Phase 8 — Advanced Testing
  "test-double-types": [
    "A stub returns a fixed result, a fake provides a working simplified implementation, and a spy records interactions for assertions. A mock typically has explicit expectations. For a transfer service, use a fake repository for state transitions and a spy when a validation failure must make no write calls. Avoid expectations on implementation details unrelated to behavior.",
    "Build a fake that stores balances and a spy that records transfer calls. Test an invalid input produces zero calls; test a valid input changes state. Explain which behaviors still require a real database integration test.",
  ],
  "testing-di": [
    "Inject a clock, repository or external client where deterministic control matters. A fake clock allows testing token expiry and retry deadlines without real sleeps. Keep concrete defaults at the composition root, and prefer interface boundaries that express domain operations instead of duplicating every concrete method.",
    "Run a token-expiration or retry test with a controlled clock. Inject a repository returning a domain error and assert the service maps it correctly. Confirm the test does not depend on environment state.",
  ],
  "service-testing": [
    "A service test exercises a business use case without HTTP or PostgreSQL. Construct two fresh accounts, call Transfer and check both balances and the returned outcome. Failure tests should assert that no partial mutation occurs. A repository fake may not model concurrent isolation, which remains a separate integration concern.",
    "Cover success, insufficient funds, same source/destination, invalid amounts and duplicate operation keys. Verify total balance conservation and that errors leave state intact. Test an injected failure between logical steps at the correct boundary.",
  ],
  "http-tests": [
    "httptest.NewRequest builds a request and NewRecorder captures a response without a real network listener. Wire the actual router and fake service to test parsing, middleware and response mapping. For connection-level behavior, use httptest.NewServer or a deployed disposable instance rather than assuming a recorder models the complete protocol.",
    "Submit a valid and invalid deposit request to the router, inspect status, headers and decoded response. Assert authorization failures do not call the service. Use a test server when checking client timeout or network behavior.",
  ],
  "repository-testing": [
    "Repository tests require real persistence semantics where constraints, transaction isolation and query behavior matter. Apply the same migrations as the application and create unique fixtures or isolate transactions. Database rollback between tests does not automatically isolate background connections opened outside the test transaction.",
    "Test create/read, missing rows, unique keys, concurrent conflicting withdrawals and rollback on credit failure. Compare stored state directly via the database. Clean fixtures and avoid sharing a fixed account ID between parallel tests.",
  ],
  "integration-tests": [
    "The project CI starts disposable PostgreSQL and RabbitMQ services for repository and event-delivery tests. Integration coverage verifies interactions that fakes cannot, including schema constraints, row locking and acknowledgements. Use explicit readiness checks and bounded test contexts instead of fixed sleeps; configure tests to fail when required environments are missing in CI.",
    "Run the documented integration suite locally with disposable services. Break a constraint or dependency configuration and confirm the relevant test fails for a clear reason. Restore it and verify fixture cleanup.",
  ],
  testcontainers: [
    "Testcontainers creates a dependency container for a test and provides runtime host and port information. Wait for actual service readiness, apply migrations, and register cleanup even if setup fails later. Pin a compatible dependency image for repeatable behavior and avoid hard-coded ports that collide across tests.",
    "Launch a disposable PostgreSQL container from a test using the selected library version, insert and query a fictional account, then terminate it. Run the test twice, including a failing case, and confirm resources are cleaned up.",
  ],
  "end-to-end-testing": [
    "An end-to-end bank scenario crosses HTTP, authentication, service and real persistence. Start the actual application against disposable dependencies, create a user and account, perform a transfer and read final balances through the public API. Tests should avoid reaching into internal state for ordinary client assertions while using diagnostic data when failures occur.",
    "Run a full happy path and a second user's forbidden read. Retry a transfer request using the same idempotency key and check the final balance. Inspect the public response and preserve logs for failure analysis.",
  ],
  "race-detection": [
    "The Go race detector instruments memory accesses and detects conflicting unsynchronized operations in the paths that execute. A clean run does not prove all possible schedules are safe. Use realistic concurrent tests exercising shared repository maps, balance reads and shutdown. It does not detect every logical race, such as non-atomic checks across multiple database calls.",
    "Run go test -race ./... with a deliberately unsafe in-memory fixture, inspect both reported accesses, then repair synchronization. Add a concurrent invariant test even after the race detector is clean.",
  ],
  "fuzz-testing": [
    "A fuzz test supplies initial seeds and then explores inputs generated by the fuzzing engine. Define properties such as parser never panics and valid amounts round-trip. Invalid requests should return documented errors. Avoid unbounded resource-intensive work from generated inputs; persist regression seeds when useful.",
    "Fuzz an amount or transaction parser with empty, malformed, boundary and Unicode seeds. Run a bounded fuzz session and reproduce any failing seed as a normal test case. Verify no invalid input changes repository state.",
  ],
  "load-testing": [
    "A representative workload defines request mix, concurrency, arrival pattern, duration and dataset size. Report throughput alongside p50/p95/p99 latency, errors and resource use. A service doing fewer requests can appear faster if rejected traffic is ignored; record successful work and saturation together.",
    "Test a local disposable bank with gradual concurrency increases. Inspect database pool waits, CPU and latency. Identify the saturation point and repeat after one measured change, using identical workload parameters.",
  ],
  "ci-testing": [
    "A pipeline checks reproducible dependencies, formatting or lint policy, static analysis, tests, security scan and build. Service containers provide PostgreSQL or RabbitMQ for integration jobs. Merge gates should evaluate the exact candidate commit; passing tests from an earlier revision do not validate later edits.",
    "Inspect the project's GitHub Actions workflow and run equivalent local commands. Introduce a failing assertion in a local branch, then confirm the pipeline blocks it. Restore it and verify the tested commit is the one deployed.",
  ],
  "table-tests": [
    "A table-driven test expresses distinct expected outcomes for the same behavior. Use meaningful names, construct fresh account state in each case, and assert both the error category and post-operation balance. Parallel subtests help exercise concurrency but are not a substitute for an explicit concurrent transfer scenario.",
    "Add a row for every validation branch and a boundary-value case not represented by ordinary inputs. Confirm a failing subtest name points directly to the case. Run go test -race when those subtests share any dependencies.",
  ],
  "test-doubles": [
    "Inject a narrowly defined repository so the service can be tested with a fake state store, a stub error or a spy. Use spies sparingly to verify important behavior such as no mutation after invalid input. Repository integration and API end-to-end tests still verify actual SQL and transport semantics.",
    "Construct a service with a successful fake and one returning ErrNotFound. Test both, then assert no write happens when validation fails. Identify which expectations cannot be established without real persistence.",
  ],
  "fuzz-load": [
    "Fuzzing explores input-space defects; load tests expose throughput and saturation; benchmarks isolate repeatable performance measurements for code paths. These tools answer different questions. A fast parser that panics on malformed input is not correct, and high throughput with failed transactions is not successful capacity.",
    "Run a bounded parser fuzz test, a benchmark with allocation statistics and a local mixed API workload. Summarize what each found and what it cannot prove. Preserve input regressions and measurable performance baselines.",
  ],
  // Phase 9 — Deployment and DevOps
  "go-binaries": [
    "go build compiles the selected command and dependencies to an executable for its target. Pure-Go builds can often avoid a C runtime dependency, but CGO-enabled programs may require shared libraries. Include configuration and any external assets separately. Inspect build metadata to understand what version was shipped.",
    "Build the bank command into a temporary output directory, run it locally and inspect go version -m on the binary. Compare with go run and verify environment configuration is still needed. Do not bundle credentials into the executable.",
  ],
  "cross-compilation": [
    "GOOS and GOARCH specify the build target. A developer on one operating system can produce a Linux amd64 binary or a Linux arm64 binary if dependencies support that target. CGO may require a matching cross-compiler and native libraries. The host cannot normally execute an incompatible binary directly.",
    "Build for two target architectures and inspect the file metadata. Run each in a matching environment, or explicitly record that only compilation was verified. Confirm target-specific files and build tags are selected correctly.",
  ],
  docker: [
    "A container image packages the executable and runtime files; a container is a running instance with its own process and filesystem isolation. Publish ports deliberately, run as an unprivileged user and supply runtime configuration through the intended environment. Container writable layers are not the correct durable storage for PostgreSQL data.",
    "Build the local capstone image and start it with fictional credentials and a disposable database. Inspect its process user and logs. Stop and recreate the application container and verify persistent data depends on the configured database volume.",
  ],
  "multi-stage-builds": [
    "A build stage includes the Go toolchain and source, runs compilation, then copies the resulting executable into a smaller runtime stage. The runtime may still require certificates, timezone data or shared libraries. Avoid copying unnecessary source or credentials into the final stage, and use a non-root runtime user.",
    "Compare a single-stage image with a multi-stage image in a local experiment. Inspect layer contents and final size; run health and HTTPS-dependent checks where appropriate. Verify the build does not assume a missing dynamic library.",
  ],
  "docker-compose": [
    "Compose describes a networked local application, database and optional broker. Inside the network, use service names instead of localhost for other containers. A dependency may start before it is ready, so health checks or retry logic are still necessary. Named volumes keep database state across container replacement.",
    "Use the documented capstone compose files, wait for readiness and perform a fictional account operation. Restart the app and verify the database persists. Inspect the merged configuration without publishing credentials, and remove only disposable volumes intentionally.",
  ],
  nginx: [
    "A reverse proxy accepts client connections and forwards requests to the upstream service. It can terminate TLS, enforce size or timeout policies and add trusted forwarding headers. The upstream should only trust such headers from configured proxies; exposing the origin directly can bypass proxy controls.",
    "Route a local request through Nginx to the bank service and compare response status and request IDs. Test an unknown path and an oversized body. Simulate upstream downtime and inspect the proxy's documented failure response.",
  ],
  "github-actions": [
    "A GitHub workflow declares events, jobs and steps. Use reproducible dependency resolution and narrow permissions; expose secrets only to jobs that need them. Pull-request checks should not publish production credentials to untrusted code. Deployment should reference the same tested source revision.",
    "Inspect the Academy workflow and compare the Node and Go jobs. Verify the build and tests run on a branch without production secrets. Review permissions and check that a validation failure prevents the intended merge or release procedure.",
  ],
  environments: [
    "Development, staging and production should have distinct configuration, credentials and data. Build an immutable artifact once where practical, then supply environment-specific settings at runtime. Staging may test deployment behavior without real customer data; never point a teaching database at production.",
    "Create a configuration matrix for local, staging and production. Start two disposable environments with different ports and storage, confirm isolation and test missing secrets. Document which settings require a restart.",
  ],
  "health-checks": [
    "Liveness answers whether the process should be restarted; readiness answers whether it should receive traffic. A database outage may make the service unready but restarting every healthy process can worsen recovery. A startup check can allow slow initialization. Keep health responses small and avoid exposing internal credentials or topology.",
    "Stop the disposable database while the HTTP process remains running. Verify readiness changes according to the implementation while liveness can remain healthy. Restore connectivity and confirm readiness recovers.",
  ],
  monitoring: [
    "Track request rate, error rate, latency and saturation, plus database pool waits and queue depth. Averages can hide tail latency. Use bounded labels such as route templates and status class; raw account IDs create high-cardinality time series and expose sensitive identifiers.",
    "Run a local workload, inject slow repository responses and inspect the metric changes. Define an alert tied to a user-facing service objective. Verify logs and metrics omit tokens and private account details.",
  ],
  deploy: [
    "The process should start with validated configuration, open dependencies, begin listening and expose readiness. During termination, stop accepting new work, drain in-flight handlers and workers within a deadline, then close dependencies. A supervisor or platform may forcibly terminate the process after its grace period.",
    "Start the local executable, send a slow request and trigger termination. Confirm the handler either finishes or reports a documented bounded failure. Test startup without database connectivity and verify deployment readiness never claims success prematurely.",
  ],
  rollback: [
    "Rollback restores a known compatible application artifact, but database migrations and external side effects may not be reversible. Use backward-compatible schema evolution so old and new versions can overlap. Record deployment IDs, tested commits, configuration changes and the criteria for deciding when to roll back.",
    "In a disposable environment, deploy a new version, simulate a regression and restore the previous image. Verify health, account data and API behavior. Identify any schema change that prevents rollback and document forward recovery.",
  ],
  "build-containers": [
    "The Go build target determines the binary's architecture; the container image targets an architecture too. A multi-stage Dockerfile can compile in one stage and copy only runtime artifacts into another. Image delivery makes dependencies repeatable but runtime secrets, database connectivity and resource limits still matter.",
    "Build and inspect the capstone container for the intended target. Start it with disposable dependencies, validate its user and health endpoints, then compare the image size and startup behavior. Keep build secrets out of layers.",
  ],
  "compose-proxy": [
    "Compose provides service discovery and dependencies for local development; Nginx can be the entry point forwarding requests to the Go service. The database should be accessible only where intended, and a proxy can enforce request and timeout policies. Separate environment credentials and volumes so one stack cannot affect another.",
    "Run the local dependency stack, check services by their network names, then make a request via a practice proxy. Stop an upstream and observe failure behavior. Restart and verify the health checks recover.",
  ],
  "ci-monitor": [
    "CI produces evidence that a commit builds and passes tests; deployment makes that artifact live. Readiness and smoke tests verify the release actually serves expected requests. Monitor runtime error and latency changes after release, and keep a compatible known-good artifact for rollback.",
    "Identify the deployed commit in the Academy's release workflow, then inspect its checks and health. In a disposable Go deployment, simulate a failed release and restore the previous artifact. Verify database compatibility and record results.",
  ],
  // Phase 10 — Advanced Backend Engineering
  "grpc-service": [
    "A gRPC service defines typed operations in a protobuf contract and generates client/server interfaces. A unary GetAccount has one request and one response; streaming operations have different lifetimes and flow control. Propagate deadlines using context, map domain errors to gRPC status codes and authorize resource access independently of serialization.",
    "Implement a local unary lookup using generated stubs and fictional data. Test success, missing account, forbidden ownership and canceled deadline. Verify the service logic is reusable across gRPC and HTTP transports.",
  ],
  protobuf: [
    "Protobuf fields have numeric tags that identify their wire representation. Add new optional-compatible fields instead of renumbering existing ones; reserve deleted tags and names. Generated code reflects the selected language API and generator version. A contract change can be wire-compatible while still changing business semantics.",
    "Create an Account message and generate Go types. Add a new field with a fresh tag and exchange messages between old and new test clients. Verify existing fields survive and document how default or absent values are treated.",
  ],
  "websocket-connections": [
    "After the HTTP upgrade, a WebSocket carries frames over a long-lived connection. Authenticate the connection, authorize subscriptions, validate origins where applicable and bound message size and queued writes. A slow consumer needs a drop, disconnect or buffering policy; unbounded queues leak memory.",
    "Create a local connection and subscribe only to an owned fictional account. Simulate a slow reader and disconnect; verify writer and reader goroutines exit. Test forbidden subscriptions and heartbeat/timeout handling.",
  ],
  "message-queues": [
    "A producer publishes a message to a broker and a consumer receives it asynchronously. Publisher confirms establish broker acceptance under the configured guarantees; consumer acknowledgements should follow durable processing. If processing succeeds but acknowledgement is lost, the message may be redelivered. Use a stable event ID and durable deduplication.",
    "Run the optional RabbitMQ capstone overlay and trigger a fictional transfer. Stop a consumer before acknowledgement and observe redelivery; verify the effect is not repeated. Test invalid messages and the configured dead-letter policy.",
  ],
  "event-architecture": [
    "A transfer command requests a change; a TransferCompleted event records a committed fact. Consumers may independently update a notification or analytics projection. Include a stable event ID, schema version and relevant identifiers; never leak sensitive details unnecessarily. Events can arrive late or out of order unless a specific ordering guarantee is established.",
    "Design an event envelope and two independent consumers. Deliver the same event twice and then a delayed event. Verify your chosen deduplication and ordering policy, and distinguish projection freshness from the authoritative balance.",
  ],
  microservices: [
    "Split services only around meaningful business and operational boundaries. A separate notification service can consume transfer events without owning the bank's transaction invariants. Network calls introduce independent failures, latency and contract versioning. A modular monolith may be simpler until team or scale needs justify distribution.",
    "Draw boundaries for account, transfer and notification capabilities, including who owns each data model. Simulate notification downtime and show why transfer correctness should not depend on the immediate success of that downstream call.",
  ],
  "distributed-systems": [
    "Remote calls can fail before, during or after the remote operation completes. A timeout tells the caller it lacks a timely answer, not that no effect occurred. Replicas and networks can disagree temporarily, so specify consistency, availability and retry assumptions. Durable keys and reconciliation help resolve uncertain outcomes.",
    "Model a transfer whose response is lost after commit, then retry with the original key. Simulate a delayed consumer and compare authoritative and projected state. Explain why a distributed timeout alone cannot replace rollback.",
  ],
  "distributed-transactions": [
    "A database transaction is atomic only across resources participating in that transaction. Independent services generally cannot share a local commit. A saga records progress across steps and uses compensating operations when appropriate; compensation is a new business action, not a magical reversal of all side effects.",
    "Design a fictional reservation flow with reserve, confirm and release steps. Simulate failure after reserve and duplicate compensation requests. Define stable operation keys, durable state transitions and cases requiring manual reconciliation.",
  ],
  outbox: [
    "Write the transfer mutation and its event outbox row in one PostgreSQL transaction. A relay later publishes the row and marks it delivered after the broker or downstream confirms acceptance. A crash between publish and marking can cause duplicate delivery, so the consumer must deduplicate durably. The outbox prevents a committed mutation without its durable event record.",
    "Run the capstone's persistent transfer flow and inspect outbox state. Simulate an unavailable downstream and restore it; confirm eventual delivery. Repeat an event and verify the durable consumer records one logical event.",
  ],
  observability: [
    "Logs describe discrete events, metrics summarize behavior over time, and traces connect work across boundaries. Correlate a request with its repository and event publish operation using a request or trace identifier. Sampling and retention affect what you can observe; sensitive fields should not be included by default.",
    "Create a slow local operation and inspect correlated logs, latency metrics and a trace where instrumented. Identify which layer consumed the time. Check labels and spans contain neither account credentials nor raw token values.",
  ],
  opentelemetry: [
    "Instrumentation creates spans around operations and propagates trace context to downstream services. An SDK processes and exports telemetry to a configured collector or backend; propagation is separate from exporting. Use context-aware instrumentation and close the provider on shutdown so buffered telemetry can flush within a deadline.",
    "Instrument a local HTTP-to-repository call using a practice exporter or collector. Inspect parent-child spans and duration, then simulate an error. Confirm sampling, resource naming and privacy settings are deliberate.",
  ],
  pprof: [
    "CPU profiles show where sampled execution time is spent; heap profiles reveal allocation and retained memory patterns; goroutine profiles help inspect blocked work. Collect representative profiles, not just an idle service. Profiling endpoints expose internal details and should not be publicly accessible without appropriate controls.",
    "Profile a disposable workload using go tool pprof and identify a hot path. Compare before and after a measured change, then inspect goroutines under cancellation. Keep the profiling listener private.",
  ],
  optimization: [
    "First define a workload and target metric, then measure and identify the primary bottleneck. A database pool wait cannot necessarily be solved by optimizing Go string allocations. Make one change at a time and compare throughput, tail latency, errors and resource use under identical conditions. Preserve correctness and readability.",
    "Baseline the local transfer workload, use metrics or a profile to select one change, then rerun unit, race and integration tests. Report performance differences with the test conditions and revert changes that trade correctness for speed.",
  ],
  "capstone-delivery": [
    "The runnable teaching project connects an HTTP API to validated account operations, PostgreSQL transactions, local token-based authentication and an outbox relay, with an optional RabbitMQ transport. The Academy's browser-side simulation is separate from this Go program. Production financial use would require additional security, operational controls, audits and domain-specific compliance.",
    "Follow the project README and CI commands, start the disposable stack and complete register, login, account creation, deposit and transfer. Test authorization, duplicate keys, rollback and event redelivery. Document your results, known limitations and shutdown/recovery behavior using only fictional data.",
  ],
  grpc: [
    "Define protobuf messages and a service contract, generate both client and server types and implement the server by delegating to the bank domain. Use deadlines and typed status codes for failure handling. Evolve field numbers compatibly and keep identity and authorization checks at the service boundary.",
    "Make a unary request from a generated client against a local server. Test missing resource and canceled context. Add a compatible field in the schema and demonstrate that an older client still reads the existing fields.",
  ],
  websockets: [
    "WebSockets push live updates to connected clients, while a message broker decouples producers from asynchronous consumers. A browser connection may disappear at any moment and is not durable. A notification service can consume a durable event and fan it out to authorized subscribers, with bounded per-connection queues.",
    "Send a fictional event to a broker and relay it to a local subscriber. Disconnect and reconnect the subscriber; verify the authoritative transaction still exists even if the live notification was missed. Enforce authorization for each subscription.",
  ],
  events: [
    "An idempotent consumer records the received event ID and its local side effect within one transaction, then acknowledges successful processing. If the broker redelivers, the unique ID prevents the effect from happening twice. Deduplication needs a retention policy appropriate to redelivery guarantees.",
    "Deliver one event several times, including concurrently, and inspect the durable consumer state. Simulate failure before commit and after commit before acknowledgement. Verify retry produces one logical outcome.",
  ],
  distributed: [
    "When the account service commits a transfer, it writes an outbox event atomically with the mutation. An independent relay can retry publishing; downstream services process events idempotently. This provides eventual cross-service coordination, not a single global transaction or automatic exactly-once delivery. Design recovery for gaps and uncertain outcomes.",
    "Simulate broker downtime, relay restart and duplicate consumer delivery in the local capstone. Verify balances remain correct and the event ultimately arrives. Draw the commit boundaries and identify what requires reconciliation.",
  ],
};

export const deepDives: Record<string, DeepDive> = Object.fromEntries(
  Object.entries(entries).map(([id, [walkthrough, verification]]) => [
    id,
    { walkthrough, verification },
  ]),
);

/** Complete local Go program; mirrored in the compiler-tested capstone. */
export const cancellationProgram =
  '// Run from project/bank: go run ./examples/canceljob\n// Try success with: go run ./examples/canceljob -timeout=5s\npackage main\n\nimport (\n\t"context"\n\t"flag"\n\t"fmt"\n\t"time"\n)\n\nfunc processTransaction(ctx context.Context, id string) error {\n\tfmt.Println("Processing:", id)\n\ttimer := time.NewTimer(4 * time.Second)\n\tdefer timer.Stop()\n\n\tselect {\n\tcase <-ctx.Done():\n\t\treturn ctx.Err()\n\tcase <-timer.C:\n\t\tfmt.Println("Transaction completed:", id)\n\t\treturn nil\n\t}\n}\n\nfunc main() {\n\ttimeout := flag.Duration("timeout", 2*time.Second, "context deadline")\n\tflag.Parse()\n\n\tctx, cancel := context.WithTimeout(context.Background(), *timeout)\n\tdefer cancel()\n\n\tif err := processTransaction(ctx, "TXN-101"); err != nil {\n\t\tfmt.Println("Error:", err)\n\t}\n}\n';
