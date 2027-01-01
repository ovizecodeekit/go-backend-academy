export type Question = {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};
export type Lesson = {
  id: string;
  title: string;
  goal: string;
  explanation: string;
  code: string;
  flow: string[];
  mistake: string;
  exercise: string;
  solution: string;
  quiz: Question[];
  comparison: string;
  reference: string;
};
const q = (
  prompt: string,
  options: string[],
  answer: number,
  explanation: string,
): Question => ({ prompt, options, answer, explanation });
export const lessons: Lesson[] = [
  {
    id: "hello",
    title: "Your first Go program",
    goal: "Understand packages, imports and the entry point.",
    explanation:
      "A Go executable starts in package main. The main function takes no arguments and returns no values. Imported packages expose exported identifiers, such as fmt.Println. Go compiles source into a native binary. Use go mod init to establish a module and go run . to build and execute during development.",
    code: `package main
import "fmt"
func main() {
    fmt.Println("Bank Account API")
}`,
    flow: [
      "Compile the package and dependencies.",
      "Enter main().",
      "Call fmt.Println and exit.",
    ],
    mistake:
      "Unused imports or local variables fail compilation; remove them instead of hiding them.",
    exercise: "Create a main package that prints Welcome to Bank Account.",
    solution: `package main
import "fmt"
func main() {
    fmt.Println("Welcome to Bank Account")
}`,
    quiz: [
      q(
        "Which package creates an executable?",
        ["main", "fmt", "bank"],
        0,
        "An executable command uses package main.",
      ),
      q(
        "What is the entry function?",
        ["start", "main", "init"],
        1,
        "main runs after package initialization.",
      ),
      q(
        "Which command runs a module package?",
        ["go start", "go execute", "go run ."],
        2,
        "go run compiles and runs a package.",
      ),
    ],
    comparison:
      "Like a Node entry file, main begins the application, but Go checks unused imports at compile time.",
    reference: "https://go.dev/doc/tutorial/getting-started",
  },
  {
    id: "pointers",
    title: "Pointers and account mutations",
    goal: "Distinguish a struct copy from a pointer to the original.",
    explanation:
      "A pointer stores the address of a value. Taking &account creates a pointer, while *p dereferences it. A pointer receiver allows a method to mutate an account. A value receiver works with a copy; copying a struct containing references is shallow. A nil pointer cannot be dereferenced safely.",
    code: `type Account struct { Balance int64 }
func (a *Account) Deposit(cents int64) {
    a.Balance += cents
}
a := Account{Balance: 100}
a.Deposit(50)
fmt.Println(a.Balance) // 150`,
    flow: [
      "Create Account with balance 100.",
      "Call Deposit with a pointer to a.",
      "Update original balance to 150.",
    ],
    mistake: "Using a value receiver for Deposit changes only a copy.",
    exercise:
      "Implement a pointer receiver Withdraw(cents int64) that rejects negative amounts and insufficient funds.",
    solution: `func (a *Account) Withdraw(cents int64) error {
    if cents <= 0 || cents > a.Balance {
        return errors.New("invalid withdrawal")
    }
    a.Balance -= cents
    return nil
}`,
    quiz: [
      q(
        "What does &a return?",
        ["Copy of a", "Address of a", "Zero value"],
        1,
        "& takes the address.",
      ),
      q(
        "Which receiver can mutate the original struct?",
        ["Account", "*Account", "Neither"],
        1,
        "A pointer receiver can modify the referenced struct.",
      ),
      q(
        "What is the zero value of a pointer?",
        ["nil", "0", "false"],
        0,
        "An uninitialized pointer is nil.",
      ),
    ],
    comparison:
      "Go structs are values, unlike normal JavaScript objects which are accessed through references.",
    reference: "https://go.dev/tour/moretypes/1",
  },
  {
    id: "errors",
    title: "Errors, wrapping and inspection",
    goal: "Preserve error identity across backend layers.",
    explanation:
      "Errors are ordinary values. Return nil for success. Use a sentinel when callers must identify a stable failure category. fmt.Errorf with %w retains the underlying error; errors.Is follows the chain. errors.As extracts matching typed errors. Do not panic for expected failures.",
    code: `var ErrFunds = errors.New("insufficient funds")
func withdraw(balance, amount int64) error {
    if amount > balance {
        return fmt.Errorf("withdraw %d: %w", amount, ErrFunds)
    }
    return nil
}
fmt.Println(errors.Is(withdraw(10, 20), ErrFunds))`,
    flow: [
      "Detect insufficient balance.",
      "Wrap the sentinel with transaction context.",
      "Caller checks errors.Is rather than text.",
    ],
    mistake:
      "Comparing error messages is fragile; %v does not wrap the error for errors.Is.",
    exercise:
      "Wrap a repository error with account ID while preserving identity.",
    solution: `return fmt.Errorf("account %s: %w", id, err)`,
    quiz: [
      q(
        "Success returns what error value?",
        ["nil", "false", "empty string"],
        0,
        "nil means no error.",
      ),
      q(
        "Which format wraps errors?",
        ["%s", "%w", "%d"],
        1,
        "%w exposes an underlying error.",
      ),
      q(
        "Which checks a wrapped sentinel?",
        ["errors.As", "errors.New", "errors.Is"],
        2,
        "errors.Is traverses wrappers.",
      ),
    ],
    comparison:
      "Unlike throwing exceptions in JavaScript, Go explicitly returns errors.",
    reference: "https://pkg.go.dev/errors",
  },
  {
    id: "generics",
    title: "10A — Generics",
    goal: "Write reusable repository helpers with type parameters.",
    explanation:
      "A type parameter lets a function operate over multiple types while keeping compile-time checks. any accepts every type. comparable allows equality and map key use. A generic function is instantiated with explicit or inferred type arguments.",
    code: `func FindByID[T any](items map[string]*T, id string) (*T, bool) {
    item, ok := items[id]
    return item, ok
}`,
    flow: [
      "Infer T from the map argument.",
      "Look up the string key.",
      "Return the correctly typed value and presence flag.",
    ],
    mistake: "any does not guarantee that two values can be compared with ==.",
    exercise: "Write GetFirst[T any] returning the first element and a bool.",
    solution: `func GetFirst[T any](items []T) (T, bool) {
    var zero T
    if len(items)==0 { return zero, false }
    return items[0], true
}`,
    quiz: [
      q(
        "What does T any allow?",
        ["Only strings", "Any type", "Only numbers"],
        1,
        "any has no type restrictions.",
      ),
      q(
        "Which constraint permits ==?",
        ["any", "comparable", "error"],
        1,
        "Comparable types support equality.",
      ),
      q(
        "Empty slice GetFirst returns?",
        ["zero T,false", "nil,true for all T", "panic"],
        0,
        "Return the zero value and false.",
      ),
    ],
    comparison:
      "Similar to TypeScript generics, but Go enforces type constraints at compile time without structural object shape inference in the same way.",
    reference: "https://go.dev/doc/tutorial/generics",
  },
  {
    id: "goroutines",
    title: "11A — Goroutines and synchronization",
    goal: "Coordinate concurrent work before the program exits.",
    explanation:
      "The go keyword schedules a function to run concurrently. Goroutines are managed by the runtime and multiplexed over OS threads. main returning ends the program, regardless of other goroutines. A WaitGroup tracks explicit Add and Done calls, not transactions automatically.",
    code: `var wg sync.WaitGroup
wg.Add(2)
for i := range 2 {
    go func(id int) {
        defer wg.Done()
        fmt.Println("worker", id)
    }(i)
}
wg.Wait()`,
    flow: [
      "Set counter to 2.",
      "Launch both goroutines.",
      "Each worker calls Done once.",
      "Wait returns at zero.",
    ],
    mistake:
      "Calling Add inside the goroutine can allow Wait to return too early.",
    exercise: "Start three workers and wait for them.",
    solution: `wg.Add(3)
for range 3 {
    go func(){ defer wg.Done(); fmt.Println("done") }()
}
wg.Wait()`,
    quiz: [
      q(
        "What happens when main returns?",
        [
          "Workers continue forever",
          "Program exits",
          "WaitGroup automatically waits",
        ],
        1,
        "The process exits.",
      ),
      q(
        "When should Add be called?",
        ["Before launching workers", "After Wait", "Inside every job here"],
        0,
        "Register workers before starting them.",
      ),
      q(
        "Is print order guaranteed?",
        ["Yes", "Only on Linux", "No"],
        2,
        "Scheduling varies.",
      ),
    ],
    comparison:
      "Goroutines support concurrent work; Promise.allSettled waits for promises but Go needs explicit synchronization here.",
    reference: "https://pkg.go.dev/sync#WaitGroup",
  },
  {
    id: "channels",
    title: "12A.1 — Channel fundamentals",
    goal: "Send typed values safely between goroutines.",
    explanation:
      "A channel is a typed communication mechanism. Sending to an unbuffered channel waits until a receiver is ready, and receiving waits for a sender. A buffered channel accepts sends while capacity remains. Channel directions restrict APIs to send-only or receive-only operations.",
    code: `ch := make(chan string)
go func() { ch <- "deposit 500" }()
message := <-ch
fmt.Println(message)`,
    flow: [
      "Create unbuffered channel.",
      "Launch sender.",
      "Receive pairs with the send.",
      "Print the transaction.",
    ],
    mistake:
      "Printing ch displays the channel value rather than receiving a transaction.",
    exercise: "Send a withdrawal message from a goroutine.",
    solution: `ch := make(chan string)
go func(){ ch <- "withdraw 200" }()
fmt.Println(<-ch)`,
    quiz: [
      q(
        "How do you receive?",
        ["ch", "<-ch", "ch <-"],
        1,
        "The arrow before ch receives.",
      ),
      q(
        "Unbuffered send needs?",
        ["Ready receiver", "Capacity 5", "close"],
        0,
        "Sender and receiver synchronize.",
      ),
      q(
        "Receive-only type?",
        ["chan<- string", "chan string", "<-chan string"],
        2,
        "Arrow toward the caller means receive-only.",
      ),
    ],
    comparison:
      "A channel is not just a Promise; sends and receives can synchronize and block.",
    reference: "https://go.dev/tour/concurrency/2",
  },
  {
    id: "buffering",
    title: "12A.2 — Buffered and unbuffered channels",
    goal: "Predict blocking based on buffer occupancy.",
    explanation:
      "A channel with capacity N can hold N queued values. A send to a full channel blocks; a receive from an empty open channel blocks. Values sent sequentially are received in FIFO order, though multiple worker completion order may vary.",
    code: `ch := make(chan string, 2)
ch <- "deposit"
ch <- "withdraw"
fmt.Println(<-ch)
ch <- "transfer"
fmt.Println(<-ch)
fmt.Println(<-ch)`,
    flow: [
      "Fill two slots.",
      "Receive deposit, freeing a slot.",
      "Send transfer.",
      "Drain withdrawal and transfer.",
    ],
    mistake:
      "A larger buffer delays blocking; it does not eliminate deadlocks.",
    exercise:
      "Use a capacity-two channel to print three jobs without deadlock.",
    solution: `ch := make(chan int, 2)
ch <- 1
ch <- 2
fmt.Println(<-ch)
ch <- 3
fmt.Println(<-ch, <-ch)`,
    quiz: [
      q(
        "Full buffer and no receiver?",
        ["Overwrites", "Blocks", "Expands"],
        1,
        "Capacity is fixed.",
      ),
      q(
        "Capacity 0 means?",
        ["Unbuffered", "Closed", "Unlimited"],
        0,
        "No queued values.",
      ),
      q(
        "Which reports capacity?",
        ["len(ch)", "close(ch)", "cap(ch)"],
        2,
        "cap returns buffer capacity.",
      ),
    ],
    comparison:
      "Unlike an ordinary JavaScript array queue, a channel coordinates waiting goroutines.",
    reference: "https://go.dev/tour/concurrency/3",
  },
  {
    id: "closing",
    title: "12A.3 — Closing channels and comma-ok",
    goal: "Recognize channel exhaustion.",
    explanation:
      "The sending side typically closes a channel after all sends finish. Closing does not discard buffered values. Once closed and empty, receives return the zero value and false; range exits. Sending to a closed channel panics. Closing a channel is not required if no receiver needs an end-of-stream signal.",
    code: `jobs := make(chan string, 2)
jobs <- "deposit"
jobs <- "withdraw"
close(jobs)
for job := range jobs {
    fmt.Println(job)
}
job, ok := <-jobs
fmt.Println(job, ok) // empty string, false`,
    flow: [
      "Queue two jobs.",
      "Close channel.",
      "Drain buffered values.",
      "Range ends and comma-ok reports false.",
    ],
    mistake:
      "Closing a channel from a receiver while senders still work can panic.",
    exercise:
      "Demonstrate two successful receives and one closed-empty receive.",
    solution: `ch := make(chan int, 2)
ch <- 1; ch <- 2; close(ch)
for range 3 { v, ok := <-ch; fmt.Println(v, ok) }`,
    quiz: [
      q(
        "Closed channel with queued items?",
        ["Items discarded", "Items remain", "Receive panics"],
        1,
        "Receives drain the buffer.",
      ),
      q(
        "When does range finish?",
        [
          "Closed and drained",
          "When no send is ready",
          "First close before drain",
        ],
        0,
        "Range drains buffered values.",
      ),
      q(
        "Send to closed channel?",
        ["Returns false", "Blocks forever", "Panics"],
        2,
        "Sending to a closed channel panics.",
      ),
    ],
    comparison:
      "Similar to ending a stream: previously queued data can still be read.",
    reference: "https://go.dev/tour/concurrency/4",
  },
  {
    id: "workers",
    title: "12A.4 — Worker pools",
    goal: "Distribute jobs across a fixed number of goroutines.",
    explanation:
      "A worker pool bounds concurrent work by starting a fixed number of workers. Each receives from a shared job channel. Register each worker with WaitGroup before starting it. The producer closes the channel, workers drain it, and Wait confirms shutdown. Jobs are not necessarily distributed evenly.",
    code: `jobs := make(chan string, 3)
var wg sync.WaitGroup
wg.Add(2)
for range 2 {
    go func() {
        defer wg.Done()
        for job := range jobs { fmt.Println(job) }
    }()
}
jobs <- "deposit 500"
jobs <- "withdraw 200"
close(jobs)
wg.Wait()`,
    flow: [
      "Launch two workers.",
      "Send jobs to the shared queue.",
      "Close jobs after submission.",
      "Wait for all workers.",
    ],
    mistake:
      "Adding one count per job but calling Done only once per worker leaves the counter positive.",
    exercise: "Run three workers for five transaction labels.",
    solution: `wg.Add(3)
for range 3 {
    go func(){ defer wg.Done(); for j := range jobs { fmt.Println(j) } }()
}
for i := range 5 { jobs <- fmt.Sprint(i) }
close(jobs)
wg.Wait()`,
    quiz: [
      q(
        "WaitGroup count here tracks?",
        ["Workers", "Jobs", "Channels"],
        0,
        "Each worker calls Done once.",
      ),
      q(
        "Which side closes jobs?",
        [
          "Receiver while producer sends",
          "Producer after all sends",
          "Any worker",
        ],
        1,
        "The producer owns job closure.",
      ),
      q(
        "Must workers process equal numbers?",
        ["Yes", "Only when buffered", "No"],
        2,
        "Scheduling and work durations vary.",
      ),
    ],
    comparison:
      "Similar to a bounded task queue in Node, rather than firing unlimited async jobs.",
    reference: "https://go.dev/blog/pipelines",
  },
  {
    id: "results",
    title: "12A.5 — Returning worker results",
    goal: "Coordinate output channel closure.",
    explanation:
      "Workers send results into a shared output channel. The coordinator waits for workers in a separate goroutine and closes results only when no sender remains. Main consumes results concurrently. Do not wait before consuming an unbuffered output: workers may be blocked on sends.",
    code: `var wg sync.WaitGroup
jobs := make(chan string, 3)
results := make(chan string)
wg.Add(2)
for range 2 {
    go func() {
        defer wg.Done()
        for j := range jobs { results <- j + " done" }
    }()
}
jobs <- "deposit"
close(jobs)
go func(){ wg.Wait(); close(results) }()
for result := range results { fmt.Println(result) }`,
    flow: [
      "Start workers.",
      "Submit and close jobs.",
      "Start output closer.",
      "Drain results until closed.",
    ],
    mistake:
      "Closing results before all workers finish risks send-on-closed-channel panic.",
    exercise: "Return a result for each of two transactions.",
    solution: `jobs <- "deposit"
jobs <- "withdraw"
close(jobs)
go func(){ wg.Wait(); close(results) }()
for r := range results { fmt.Println(r) }`,
    quiz: [
      q(
        "When close results?",
        [
          "Before workers start",
          "After all senders finish",
          "After first result",
        ],
        1,
        "Wait confirms all workers have stopped.",
      ),
      q(
        "Unbuffered result consumer must?",
        ["Receive concurrently", "Wait for workers first", "Close jobs never"],
        0,
        "Otherwise sends can block.",
      ),
      q(
        "Result completion order is?",
        ["Always input order", "Alphabetical", "Not guaranteed"],
        2,
        "Independent workers finish at different times.",
      ),
    ],
    comparison:
      "Like collecting asynchronous results, but output delivery has explicit synchronization.",
    reference: "https://go.dev/blog/pipelines",
  },
  {
    id: "result-errors",
    title: "12A.6 — Error handling through channels",
    goal: "Return structured success or failure through one result channel.",
    explanation:
      "A result struct can contain a message and an error. Channel transport does not throw exceptions. The receiver checks Err before using the result. Preserve job identity for diagnostics. Distinguish ordinary job failures from pool cancellation.",
    code: `type TransactionResult struct {
    Message string
    Err error
}
result := TransactionResult{Message: "withdraw 50000", Err: errors.New("insufficient balance")}
if result.Err != nil { fmt.Println(result.Message, result.Err) }`,
    flow: [
      "Process job.",
      "Build structured result.",
      "Send result to consumer.",
      "Check Err.",
    ],
    mistake: "Do not infer success from message text.",
    exercise: "Create a success and failure result struct.",
    solution: `ok := TransactionResult{Message:"deposit complete"}
failed := TransactionResult{Message:"withdraw", Err:errors.New("insufficient funds")}`,
    quiz: [
      q(
        "Success error field?",
        ["nil", "false", "empty string"],
        0,
        "The zero value of error is nil.",
      ),
      q(
        "How check failure?",
        ["Message == empty", "Err != nil", "Err == false"],
        1,
        "An error value indicates failure.",
      ),
      q(
        "Why preserve job ID?",
        ["No reason", "To guarantee order", "To identify failed operations"],
        2,
        "Diagnostics need context.",
      ),
    ],
    comparison:
      "Comparable to discriminated unions in TypeScript, but idiomatic Go often uses an error field.",
    reference: "https://go.dev/blog/error-handling-and-go",
  },
  {
    id: "deadlocks",
    title: "12A.7 — Channel deadlocks",
    goal: "Identify sends and receives that cannot progress.",
    explanation:
      "A deadlock occurs when no goroutine can make progress. A lone send on an unbuffered channel blocks. A full buffered channel blocks further sends. An empty open channel blocks receivers. The runtime detects many global deadlocks, but blocked goroutines inside a running server may instead leak.",
    code: `ch := make(chan string, 2)
ch <- "hello"
ch <- "world"
fmt.Println(<-ch)
ch <- "!"
fmt.Println(<-ch)
fmt.Println(<-ch)`,
    flow: [
      "Fill buffer.",
      "Receive to release capacity.",
      "Send third message.",
      "Drain remaining values.",
    ],
    mistake: "Buffering is not a general fix for cyclic waiting.",
    exercise:
      "Explain why sending three times to a capacity-two channel before receiving blocks.",
    solution:
      "The third send waits for a receiver. Since the sole goroutine cannot reach the receive, it cannot progress.",
    quiz: [
      q(
        "No receiver on unbuffered send?",
        ["Blocks", "Drops", "Stores"],
        0,
        "A receiver is required.",
      ),
      q(
        "Empty open channel receive?",
        ["Returns zero", "Blocks", "Panics"],
        1,
        "Waits for a value.",
      ),
      q(
        "Does buffering eliminate deadlock?",
        ["Always", "Only strings", "No"],
        2,
        "A full buffer still blocks.",
      ),
    ],
    comparison:
      "Like a pending promise without a resolver, although Go may detect a global deadlock.",
    reference: "https://go.dev/ref/spec#Channel_types",
  },
  {
    id: "select",
    title: "12A.8 — Select statements",
    goal: "Wait for one of multiple channel operations.",
    explanation:
      "select executes exactly one ready case. If multiple communications can proceed, Go makes a uniform pseudo-random choice. Without default, it blocks until a case can proceed. With default, it proceeds immediately when none are ready. A default inside a tight loop can cause busy spinning.",
    code: `select {
case d := <-depositCh:
    fmt.Println(d)
case w := <-withdrawCh:
    fmt.Println(w)
default:
    fmt.Println("no transaction available")
}`,
    flow: [
      "Evaluate channel operands.",
      "Find cases that can communicate.",
      "Choose one ready case or default.",
      "Execute its body.",
    ],
    mistake:
      "The first case does not have priority; starting a goroutine does not guarantee its send is ready.",
    exercise: "Use two buffered channels to demonstrate two ready cases.",
    solution: `a,b := make(chan string,1),make(chan string,1)
a <- "deposit"; b <- "withdraw"
select { case v := <-a: fmt.Println(v); case v := <-b: fmt.Println(v) }`,
    quiz: [
      q(
        "Two ready cases?",
        ["First wins", "Both execute", "One pseudo-random choice"],
        2,
        "Go does not prioritize case order.",
      ),
      q(
        "No ready case with default?",
        ["Default runs", "Blocks", "Panics"],
        0,
        "Default makes the select non-blocking.",
      ),
      q(
        "Default in tight loop may cause?",
        ["Automatic pause", "Busy spinning", "Channel closure"],
        1,
        "It may repeatedly execute without waiting.",
      ),
    ],
    comparison:
      "Promise.race settles with the first settled promise; select chooses a ready communication and does not cancel other operations.",
    reference: "https://go.dev/ref/spec#Select_statements",
  },
  {
    id: "context",
    title: "12A.9 — Context and cancellation",
    goal: "Understand cooperative cancellation and deadlines.",
    explanation:
      "context.Context carries a cancellation signal, deadline and request-scoped values. WithTimeout creates a child with a maximum lifetime. Done returns a receive-only channel that closes on cancellation. Err reports Canceled or DeadlineExceeded. Cancel does not interrupt arbitrary code. Always release the returned cancel function.",
    code: `ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
defer cancel()
ticker := time.NewTicker(500*time.Millisecond)
defer ticker.Stop()
for {
    select {
    case <-ctx.Done(): fmt.Println(ctx.Err()); return
    case <-ticker.C: fmt.Println("processing")
    }
}`,
    flow: [
      "Create deadline.",
      "Create periodic ticker.",
      "Select tick or cancellation.",
      "Stop ticker and return.",
    ],
    mistake:
      "A deferred cancel cannot end a synchronous infinite operation if the enclosing function never returns.",
    exercise: "Return ctx.Err when cancellation occurs in a ticker loop.",
    solution: `for {
    select {
    case <-ctx.Done(): return ctx.Err()
    case <-ticker.C: fmt.Println("processing")
    }
}`,
    quiz: [
      q(
        "What does cancel do?",
        [
          "Forcibly kills goroutines",
          "Signals via Done",
          "Closes all channels",
        ],
        1,
        "Cancellation is cooperative.",
      ),
      q(
        "Timeout error?",
        ["context.Canceled always", "nil", "context.DeadlineExceeded"],
        2,
        "Deadline expiration has a distinct error.",
      ),
      q(
        "Ticker stops automatically on cancellation?",
        ["No", "Yes", "Only unbuffered"],
        0,
        "Call ticker.Stop.",
      ),
    ],
    comparison:
      "Similar to AbortSignal in Node.js: operations must observe the signal.",
    reference: "https://pkg.go.dev/context",
  },
  {
    id: "propagation",
    title: "12A.10 — Context propagation",
    goal: "Preserve the request lifetime across service layers.",
    explanation:
      "Pass ctx as the first argument through handler, service and repository. Derived contexts inherit cancellation and cannot extend a parent's deadline. Cancelling a child leaves its parent active. Replacing the incoming context with Background loses request cancellation. Database APIs such as QueryRowContext can respect cancellation subject to driver behavior.",
    code: `func (s *Service) Get(ctx context.Context, id string) (*Account,error) {
    child, cancel := context.WithTimeout(ctx, 5*time.Second)
    defer cancel()
    return s.repo.Get(child,id)
}`,
    flow: [
      "Read request context in handler.",
      "Derive an optional shorter timeout.",
      "Pass child to repository.",
      "Return result or error.",
    ],
    mistake:
      "A five-second child timeout will not override a parent cancelled after two seconds.",
    exercise: "Write a service method forwarding ctx to repo.Process.",
    solution: `func (s *PaymentService) ProcessPayment(ctx context.Context,id string) error {
    return s.repo.Process(ctx,id)
}`,
    quiz: [
      q(
        "Client disconnects after 2s, child timeout 5s?",
        ["Child waits 5s", "Child cancelled with parent", "Child panics"],
        1,
        "Cancellation travels down the context tree.",
      ),
      q(
        "Cancel child; parent?",
        ["Still active", "Always cancelled", "Deadline extended"],
        0,
        "Cancellation does not travel upward.",
      ),
      q(
        "Which preserves request lifetime?",
        ["Background()", "TODO()", "Passed ctx"],
        2,
        "Use incoming context.",
      ),
    ],
    comparison:
      "Pass an AbortSignal through Node services instead of creating an unrelated one.",
    reference: "https://pkg.go.dev/context",
  },
  {
    id: "context-workers",
    title: "12A.11 — Context-aware worker pools",
    goal: "Support normal completion and cancellation while waiting for jobs.",
    explanation:
      "Use select to wait on both ctx.Done and jobs. Check comma-ok to stop when the closed channel drains. WaitGroup counts worker completion. If cancellation and a buffered job are both ready, either may be chosen; case order gives no priority. Job processing must separately observe cancellation.",
    code: `func worker(ctx context.Context,jobs <-chan string,wg *sync.WaitGroup) {
    defer wg.Done()
    for {
        select {
        case <-ctx.Done(): return
        case j,ok := <-jobs:
            if !ok { return }
            fmt.Println(j)
        }
    }
}`,
    flow: [
      "Start workers with a shared context.",
      "Receive jobs or cancellation.",
      "Drain normal closed channel or return upon cancellation.",
      "Done decrements WaitGroup.",
    ],
    mistake:
      "Using default and printing the channel busy-spins; counting jobs with Add while workers call Done once deadlocks.",
    exercise:
      "Start two context-aware workers, send three buffered jobs, keep jobs open and wait for a three-second timeout.",
    solution: `ctx,cancel := context.WithTimeout(context.Background(),3*time.Second)
defer cancel()
jobs := make(chan string,3)
var wg sync.WaitGroup
wg.Add(2)
for range 2 { go worker(ctx,jobs,&wg) }
for i := range 3 { jobs <- fmt.Sprintf("job %d",i) }
wg.Wait()
close(jobs)`,
    quiz: [
      q(
        "Closed jobs drain in 100ms; deadline 3s. Workers stop?",
        ["At 3s only", "Immediately on close, discarding jobs", "After drain"],
        2,
        "Normal completion does not require a timeout.",
      ),
      q(
        "Cancellation while sleeping?",
        [
          "Interrupts sleep",
          "Wait until sleep finishes and select runs",
          "Kills worker",
        ],
        1,
        "Sleep is not context-aware.",
      ),
      q(
        "Cancellation and buffered job ready?",
        ["Either can win", "Cancellation always first", "Job always first"],
        0,
        "select chooses among ready cases.",
      ),
    ],
    comparison:
      "Similar to worker tasks that listen for AbortSignal, with explicit goroutine synchronization.",
    reference: "https://go.dev/blog/pipelines",
  },
  {
    id: "job-cancel",
    title: "12A.12 — Cancellation during job processing",
    goal: "Make ongoing simulated operations cancellable.",
    explanation:
      "The outer worker select is no longer waiting while its job function runs. A timed operation must observe its context itself. Use select with a timer to simulate cancellable work rather than time.Sleep. Return ctx.Err on cancellation. Real database writes require transactional consistency; cancellation does not undo committed side effects.",
    code: `func processTransaction(ctx context.Context, job string) error {
    fmt.Println("Processing:", job)
    select {
    case <-ctx.Done():
        return ctx.Err()
    case <-time.After(4*time.Second):
        fmt.Println("Transaction completed")
        return nil
    }
}`,
    flow: [
      "Worker calls processTransaction with ctx.",
      "Select waits for timer or cancellation.",
      "Two-second deadline wins over four-second timer in normal scheduling.",
      "Return deadline error to worker.",
    ],
    mistake:
      "time.Sleep is not cancellable, and an outer select cannot interrupt it.",
    exercise:
      "Implement a four-second simulated transaction and test with a two-second context timeout.",
    solution: `ctx,cancel := context.WithTimeout(context.Background(),2*time.Second)
defer cancel()
if err := processTransaction(ctx,"TXN-101"); err != nil {
    fmt.Println("Error:",err)
}`,
    quiz: [
      q(
        "Which makes the wait cancellable?",
        ["time.Sleep", "select with Done and timer", "WaitGroup"],
        1,
        "Both operations can be selected.",
      ),
      q(
        "After a two-second deadline during four-second work?",
        [
          "Usually returns deadline error around two seconds",
          "Always completes four seconds",
          "Panic",
        ],
        0,
        "The cancellation channel becomes ready.",
      ),
      q(
        "Does cancellation undo committed writes?",
        ["Always", "Only in workers", "No"],
        2,
        "Use database transaction semantics and idempotency.",
      ),
    ],
    comparison: "Node timers/promises setTimeout accepts an AbortSignal.",
    reference: "https://pkg.go.dev/context",
  },
];
export const phases = [
  {
    title: "Go Fundamentals",
    topics: [
      "Introduction to Go",
      "Installation and development environment",
      "Hello World and program structure",
      "Variables and constants",
      "Primitive data types",
      "Operators",
      "Conditional statements",
      "Loops and control flow",
      "Functions",
      "Multiple and named return values",
      "Arrays and slices",
      "Maps",
      "Structs",
      "Pointers",
      "Methods and receivers",
      "Interfaces and method sets",
    ],
    ids: ["hello", "pointers"],
  },
  {
    title: "Professional Go Foundations",
    topics: [
      "Error handling",
      "Custom errors",
      "Error wrapping and inspection",
      "Defer",
      "Panic and recover",
      "Packages and imports",
      "Exported identifiers",
      "Go modules",
      "Dependency management and MVS",
      "Private modules and dependency security",
      "Unit testing",
      "Table-driven tests",
      "Subtests and parallel tests",
      "Coverage",
      "Benchmarks",
    ],
    ids: ["errors"],
  },
  {
    title: "Intermediate Go and Concurrency",
    topics: [
      "Advanced slices and maps",
      "Generics",
      "Type constraints",
      "Goroutines and scheduler",
      "Goroutine lifecycle and synchronization",
      "Channels and worker pools",
      "Mutex and RWMutex",
      "Atomic operations",
      "sync.Once",
      "Thread-safe repositories",
      "Advanced context patterns",
      "Fan-in and fan-out",
      "Pipelines",
      "Semaphores",
      "errgroup",
      "Backpressure",
      "Graceful shutdown",
    ],
    ids: [
      "generics",
      "goroutines",
      "channels",
      "buffering",
      "closing",
      "workers",
      "results",
      "result-errors",
      "deadlocks",
      "select",
      "context",
      "propagation",
      "context-workers",
      "job-cancel",
    ],
  },
  {
    title: "HTTP and REST APIs",
    topics: [
      "HTTP fundamentals",
      "net/http server",
      "Routing and path parameters",
      "HTTP request lifecycle",
      "JSON encoding and decoding",
      "Request validation",
      "Middleware",
      "Context propagation",
      "HTTP error handling",
      "REST API design",
      "Chi router",
      "Gin and Echo",
      "OpenAPI",
      "Bank Account REST API",
    ],
    ids: [],
  },
  {
    title: "Database and Persistence",
    topics: [
      "PostgreSQL",
      "Relational design",
      "database/sql",
      "pgx",
      "Migrations",
      "Repository pattern",
      "CRUD",
      "Prepared statements",
      "Connection pooling",
      "Transactions",
      "Isolation",
      "Locking",
      "SQLC",
      "GORM",
      "Pagination and filtering",
      "Query optimization",
    ],
    ids: [],
  },
  {
    title: "Authentication and Security",
    topics: [
      "User registration",
      "Password hashing",
      "Authentication",
      "JWT",
      "Refresh tokens",
      "Auth middleware",
      "RBAC",
      "CORS",
      "Rate limiting",
      "Input validation",
      "OWASP API security",
      "Secrets",
      "Idempotency",
    ],
    ids: [],
  },
  {
    title: "Production Backend Architecture",
    topics: [
      "Layered architecture",
      "Clean architecture",
      "Dependency injection",
      "Configuration",
      "slog",
      "Centralized errors",
      "Redis",
      "Caching",
      "Background jobs",
      "Scheduling",
      "Retries",
      "Circuit breakers",
      "Graceful shutdown",
    ],
    ids: [],
  },
  {
    title: "Advanced Testing",
    topics: [
      "Test doubles",
      "Dependency injection",
      "Service testing",
      "HTTP testing",
      "Repository testing",
      "Integration tests",
      "Testcontainers",
      "End-to-end tests",
      "Race detection",
      "Fuzz testing",
      "Load testing",
      "CI testing",
    ],
    ids: [],
  },
  {
    title: "Deployment and DevOps",
    topics: [
      "Go binaries",
      "Cross-compilation",
      "Docker",
      "Multi-stage builds",
      "Docker Compose",
      "Nginx",
      "GitHub Actions",
      "Environments",
      "Health checks",
      "Monitoring",
      "Deployment",
      "Rollback",
    ],
    ids: [],
  },
  {
    title: "Advanced Backend Engineering",
    topics: [
      "gRPC",
      "Protocol Buffers",
      "WebSockets",
      "Message queues",
      "Event-driven architecture",
      "Microservices",
      "Distributed systems",
      "Distributed transactions",
      "Outbox pattern",
      "Observability",
      "OpenTelemetry",
      "pprof",
      "Optimization",
      "Capstone",
    ],
    ids: [],
  },
];
const extension: { phase: number; lesson: Lesson }[] = [
  {
    phase: 4,
    lesson: {
      id: "http",
      title: "HTTP servers with net/http",
      goal: "Expose a safe read-only account endpoint.",
      explanation:
        "The net/http package runs an HTTP server and dispatches requests to a handler. A handler receives ResponseWriter and Request; methods and paths are routing constraints. Set headers before writing status or body. Use the request context for downstream work. Configure timeouts and handle server errors in production.",
      code: `mux := http.NewServeMux()
mux.HandleFunc("GET /accounts/{id}",func(w http.ResponseWriter,r *http.Request){
    w.Header().Set("Content-Type","application/json")
    json.NewEncoder(w).Encode(map[string]string{"id":r.PathValue("id")})
})
srv := &http.Server{Addr:":8080",Handler:mux,ReadHeaderTimeout:5*time.Second}
log.Fatal(srv.ListenAndServe())`,
      flow: [
        "Listen on port 8080.",
        "Match method and path.",
        "Read path parameter.",
        "Encode JSON response.",
      ],
      mistake: "Do not write headers after the first response body write.",
      exercise: "Add GET /health returning status 200 and JSON.",
      solution: `mux.HandleFunc("GET /health",func(w http.ResponseWriter,r *http.Request){
    w.Header().Set("Content-Type","application/json")
    json.NewEncoder(w).Encode(map[string]string{"status":"ok"})
})`,
      quiz: [
        q(
          "Which contains request context?",
          ["ResponseWriter", "Request", "ServeMux"],
          1,
          "r.Context returns it.",
        ),
        q(
          "When set Content-Type?",
          ["Before writing body", "After response", "Never"],
          0,
          "Headers are committed on first write.",
        ),
        q(
          "What does PathValue read?",
          ["Database row", "Port", "Matched path parameter"],
          2,
          "It reads route wildcards.",
        ),
      ],
      comparison:
        "ServeMux is analogous to Express routing, while handlers use explicit writer and request values.",
      reference: "https://pkg.go.dev/net/http",
    },
  },
  {
    phase: 5,
    lesson: {
      id: "db",
      title: "Database transactions",
      goal: "Understand atomic account transfers.",
      explanation:
        "A database transaction groups statements so they commit or roll back together. Use BeginTx with the request context, defer rollback, perform statements on tx rather than db, and check commit errors. A real transfer requires validated amounts, concurrency controls and durable idempotency. Parameterized SQL separates values from SQL syntax.",
      code: `tx, err := db.BeginTx(ctx,nil)
if err != nil { return err }
defer tx.Rollback()
// debit and credit must both use tx
if err := debit(ctx,tx,from,cents); err != nil { return err }
if err := credit(ctx,tx,to,cents); err != nil { return err }
return tx.Commit()`,
      flow: [
        "Begin transaction.",
        "Debit source account.",
        "Credit destination account.",
        "Commit both changes or roll back on failure.",
      ],
      mistake:
        "Calling db.ExecContext inside a transaction uses a different connection and can bypass atomicity.",
      exercise: "Explain why deferred Rollback is safe after Commit.",
      solution:
        "After successful Commit the transaction is finished; Rollback returns sql.ErrTxDone. Before commit, deferred rollback releases the transaction on failure.",
      quiz: [
        q(
          "Where perform statements?",
          ["db only", "tx", "Either guarantees atomicity"],
          1,
          "Use the transaction handle.",
        ),
        q(
          "When check commit error?",
          ["Always", "Never", "Only debug"],
          0,
          "Commit may fail.",
        ),
        q(
          "Do parameters help prevent injection?",
          ["No", "Only numbers", "Yes"],
          2,
          "Values are separated from SQL.",
        ),
      ],
      comparison:
        "Similar to a transaction callback in a Node database library, but database/sql makes the handle explicit.",
      reference: "https://go.dev/doc/database/execute-transactions",
    },
  },
  {
    phase: 6,
    lesson: {
      id: "auth",
      title: "Authentication versus authorization",
      goal: "Enforce account ownership independently of identity.",
      explanation:
        "Authentication establishes who the caller is. Authorization decides whether that caller may perform an operation. A verified identity is not enough to access an arbitrary account ID: enforce ownership or an explicit permission policy on every protected operation. Never trust a user ID taken directly from client JSON, and fail closed when identity is missing.",
      code: `func canView(callerID, ownerID string) bool {
    return callerID != "" && callerID == ownerID
}`,
      flow: [
        "Validate the credential at the boundary.",
        "Obtain a verified caller identity.",
        "Load the account owner.",
        "Apply authorization before returning data.",
      ],
      mistake:
        "Checking only whether a user is logged in exposes other users' records.",
      exercise:
        "Explain why GET /accounts/123 must check ownership even with a valid token.",
      solution:
        "The token establishes the caller; the requested account may belong to a different user. Check ownership or a deliberate role permission.",
      quiz: [
        q(
          "Authentication establishes?",
          ["Identity", "Account ownership", "Database isolation"],
          0,
          "Authentication establishes identity.",
        ),
        q(
          "Valid token means access to every account?",
          ["Yes", "No", "Only GET"],
          1,
          "Authorization is separate.",
        ),
        q(
          "Trust user ID from request JSON?",
          ["Always", "If numeric", "No"],
          2,
          "Use a verified identity.",
        ),
      ],
      comparison:
        "Express authentication middleware and resource-level authorization have the same separate responsibilities.",
      reference: "https://owasp.org/API-Security/",
    },
  },
  {
    phase: 7,
    lesson: {
      id: "architecture",
      title: "Dependency injection and service boundaries",
      goal: "Decouple service logic from storage implementation.",
      explanation:
        "Define a small interface at the consumer boundary. A service accepts the repository through its constructor. The implementation may be memory-based or database-backed as long as it satisfies the interface. This enables testing without production infrastructure. Avoid interfaces that merely duplicate huge concrete APIs.",
      code: `type AccountReader interface {
    Get(ctx context.Context,id string) (*Account,error)
}
type Service struct { repo AccountReader }
func NewService(repo AccountReader) *Service {
    return &Service{repo:repo}
}`,
      flow: [
        "Define the behavior needed by the service.",
        "Construct a concrete repository.",
        "Inject it into the service.",
        "Swap a test double when testing.",
      ],
      mistake:
        "Creating database connections inside each service method couples logic to infrastructure.",
      exercise:
        "Define an interface with a Save method accepting context and Account.",
      solution: `type AccountWriter interface {
    Save(ctx context.Context,a Account) error
}`,
      quiz: [
        q(
          "Where define small interface?",
          ["Consumer boundary", "Only database server", "Global state"],
          0,
          "Consumers specify needed behavior.",
        ),
        q(
          "Benefit of injection?",
          ["No compiler", "Replace dependency in tests", "Guarantees no bugs"],
          1,
          "Tests can use a fake.",
        ),
        q(
          "Does Go require explicit implements?",
          ["Yes", "Only interfaces", "No"],
          2,
          "Method sets satisfy interfaces implicitly.",
        ),
      ],
      comparison:
        "Comparable to passing a repository into a TypeScript service constructor.",
      reference: "https://go.dev/tour/methods/10",
    },
  },
  {
    phase: 8,
    lesson: {
      id: "table-tests",
      title: "Table-driven testing",
      goal: "Cover boundary cases using named subtests.",
      explanation:
        "A table-driven test stores input and expected output as rows. Loop through cases and use t.Run with descriptive labels. Check the actual result against the expected value, including errors. Keep tests independent. Run go test ./... and use -race for tests that exercise concurrent code.",
      code: `func TestValidAmount(t *testing.T) {
    cases := []struct{ name string; cents int64; want bool }{
        {"positive",100,true},{"zero",0,false},{"negative",-1,false},
    }
    for _,tc := range cases {
        t.Run(tc.name,func(t *testing.T){
            if got:=tc.cents>0; got!=tc.want {
                t.Fatalf("got %v, want %v",got,tc.want)
            }
        })
    }
}`,
      flow: [
        "Define expected results.",
        "Run each case as named subtest.",
        "Report failures with input and expected result.",
        "Run from CLI.",
      ],
      mistake: "Tests with shared mutable state can fail nondeterministically.",
      exercise: "Add a case for one cent and explain why it matters.",
      solution: `{"minimum positive",1,true},`,
      quiz: [
        q(
          "Subtest function?",
          ["t.Run", "t.Start", "go Run"],
          0,
          "t.Run creates a named subtest.",
        ),
        q(
          "Which detects races during tests?",
          ["go fmt", "go test -race", "go mod"],
          1,
          "Race detector observes executed operations.",
        ),
        q(
          "Does passing prove absence of races?",
          ["Yes", "Always", "No"],
          2,
          "Coverage depends on paths exercised.",
        ),
      ],
      comparison: "Similar to Jest test.each, built into Go testing.",
      reference: "https://pkg.go.dev/testing",
    },
  },
  {
    phase: 9,
    lesson: {
      id: "deploy",
      title: "Build and graceful process termination",
      goal: "Build an executable and stop HTTP work gracefully.",
      explanation:
        "go build compiles a command into a binary for a target platform. A deployment should configure environment, readiness and termination behavior. Signal notification can cancel a root context, then http.Server.Shutdown drains active connections up to a bounded deadline. An expired shutdown does not itself force-close all connections; handle errors deliberately.",
      code: `ctx,stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
defer stop()
<-ctx.Done()
shutdown,cancel := context.WithTimeout(context.Background(),10*time.Second)
defer cancel()
if err:=srv.Shutdown(shutdown); err!=nil { log.Println(err) }`,
      flow: [
        "Build binary with go build.",
        "Start server in a goroutine.",
        "Receive termination signal.",
        "Use fresh bounded context for shutdown.",
      ],
      mistake:
        "Deriving the shutdown timeout from the already cancelled context cancels shutdown immediately.",
      exercise: "Explain why create a fresh shutdown context.",
      solution:
        "The signal context is already cancelled; a fresh root allows the server time to drain.",
      quiz: [
        q(
          "Build executable command?",
          ["go build", "go test", "go mod"],
          0,
          "go build compiles packages.",
        ),
        q(
          "Shutdown context parent should be?",
          ["Already cancelled request", "Fresh active context", "nil"],
          1,
          "Give shutdown its own bounded lifetime.",
        ),
        q(
          "Does Shutdown wait for hijacked connections?",
          ["Always", "Only JSON", "No"],
          2,
          "They require separate handling.",
        ),
      ],
      comparison:
        "Similar to handling SIGTERM and closing an Express server before container termination.",
      reference: "https://pkg.go.dev/net/http#Server.Shutdown",
    },
  },
  {
    phase: 10,
    lesson: {
      id: "events",
      title: "Idempotent event consumers",
      goal: "Handle duplicate delivery without applying a transfer twice.",
      explanation:
        "Many message systems use at-least-once delivery: duplicate events can occur after a timeout or crash. Give each event a stable ID and store processed IDs durably with the business effect in one database transaction. Acknowledge only after durable commit. Do not rely on an in-memory map across restarts. Design events to avoid unnecessary sensitive data.",
      code: `// Conceptual transaction sequence:
// 1. INSERT event ID with unique constraint.
// 2. If duplicate: skip effect and acknowledge.
// 3. Apply business effect in same transaction.
// 4. Commit, then acknowledge message.`,
      flow: [
        "Receive event with stable ID.",
        "Check durable uniqueness in transaction.",
        "Apply effect only once.",
        "Commit then acknowledge.",
      ],
      mistake:
        "Acknowledging before commit can lose work if the consumer crashes.",
      exercise:
        "Explain what occurs if commit succeeds but acknowledgment fails.",
      solution:
        "The broker may redeliver. The durable event ID prevents reapplying the effect; acknowledge the duplicate.",
      quiz: [
        q(
          "At-least-once delivery permits?",
          ["Duplicates", "No messages", "Exactly one execution always"],
          0,
          "Redelivery can occur.",
        ),
        q(
          "When acknowledge?",
          ["Before write", "After durable commit", "Before receive"],
          1,
          "Avoid losing work.",
        ),
        q(
          "Is memory-only event tracking enough across restarts?",
          ["Yes", "Only strings", "No"],
          2,
          "Use durable deduplication.",
        ),
      ],
      comparison:
        "The same idempotency and acknowledgment principles apply to Node queue consumers.",
      reference: "https://go.dev/doc/database/execute-transactions",
    },
  },
];
for (const item of extension) {
  lessons.push(item.lesson);
  phases[item.phase - 1].ids.push(item.lesson.id);
}
import { expansion } from "./expansion.ts";
for (const item of expansion) {
  lessons.push(item.lesson);
  phases[item.phase - 1].ids.push(item.lesson.id);
}
import { focused } from "./focused.ts";
import { topicLessonIds } from "./topic-map.ts";
for (const item of focused) {
  lessons.push(item.lesson);
  phases[item.phase - 1].ids.push(item.lesson.id);
}
const preferred = [
  [
    "setup",
    "hello",
    "types",
    "control",
    "functions",
    "collections",
    "pointers",
    "interfaces",
  ],
  ["errors", "error-types", "defer", "modules", "unit-tests", "coverage"],
  [
    "generics",
    "constraints",
    "goroutines",
    "scheduler",
    "channels",
    "buffering",
    "closing",
    "workers",
    "results",
    "result-errors",
    "deadlocks",
    "select",
    "context",
    "propagation",
    "context-workers",
    "job-cancel",
    "result-cancel",
    "producer-cancel",
    "mutex",
    "atomic-once",
    "pipelines",
    "errgroup",
  ],
  ["http", "routing", "json-validation", "middleware"],
  ["sql-model", "sql-crud", "db", "isolation", "query-design"],
  ["auth", "passwords", "jwt-auth", "api-protection", "idempotency"],
  ["architecture", "config-logging", "redis-cache", "jobs-retries"],
  [
    "table-tests",
    "test-doubles",
    "http-tests",
    "integration-tests",
    "fuzz-load",
  ],
  ["build-containers", "compose-proxy", "deploy", "ci-monitor"],
  ["grpc", "websockets", "events", "distributed", "observability"],
];
for (let n = 0; n < phases.length; n++) {
  const p = phases[n];
  const primary = [...topicLessonIds[n]];
  const orderedIds =
    n === 2
      ? [
          "slice-aliasing",
          ...preferred[n],
          ...primary.filter(
            (id) => id !== "slice-aliasing" && !preferred[n].includes(id),
          ),
        ]
      : [...primary, ...preferred[n].filter((id) => !primary.includes(id))];
  p.ids.sort((a, b) => orderedIds.indexOf(a) - orderedIds.indexOf(b));
}
// Extra worked explanations for concurrency failure modes observed in practice.
const teachingNotes: Record<string, string> = {
  "result-errors":
    "An unbuffered results channel creates backpressure. If main sends all jobs before it begins receiving results, a larger workload can block: workers await result receivers while main awaits a free jobs slot. Use a concurrent producer and drain results concurrently. Register WaitGroup workers before starting them; close jobs after the producer finishes, and close results only after every sender exits.",
  deadlocks:
    "A buffer of capacity two can store hello and world; the third send blocks until a receiver takes an item. Spawning a receiver goroutine lets that send progress, but main may then return before the receiver prints every message. Close the jobs channel when sends finish and wait for the receiver using a WaitGroup. Do not wait for a range receiver to exit before closing its channel.",
  select:
    "An unbuffered send in a newly started goroutine may not yet be ready when select executes. A default branch means that select never waits; it does not prove a transaction will never arrive. If both buffered values are ready, select chooses one and exits unless repeated in a loop. Closed drained channels remain ready and yield the zero value with ok=false; set a local channel variable to nil to disable its case while handling other streams.",
  context:
    "A ticker emits periodic values on ticker.C; stop it when the worker exits. With a 500ms ticker and a 2s deadline, the deadline and fourth tick can become ready near the same time, so the exact printed count is not guaranteed. time.After creates a one-shot delay whereas a ticker models recurring work. Neither timer interrupts a function that does not select on cancellation.",
  propagation:
    "A handler should pass r.Context through service and repository rather than create context.Background inside the chain. A child context may shorten but never extend its parent's effective deadline. WithTimeout returns a cancel function: defer it even if the operation normally finishes quickly.",
  "context-workers":
    "A WaitGroup counts the lifetime of two workers, not three jobs: call Add(2) before launching the goroutines. Do not print the channel itself, receive and print each value. In normal completion, send all jobs, close jobs, then Wait so the workers' range/receive loop can finish immediately. The exercise deliberately waits for the timeout by leaving jobs open; that is a cancellation demonstration, not the recommended normal-completion sequence.",
  "job-cancel":
    "Compare the two paths: with time.Sleep(4*time.Second), a two-second deadline does not interrupt the sleep and main waits for the function to finish. With select on ctx.Done and the timer, the job returns promptly on deadline under normal scheduling. In a worker, handle the job error, then return or safely report the error using a cancellation-aware send. Cancellation does not automatically roll back an already committed DB write.",
};
for (const l of lessons)
  if (teachingNotes[l.id]) l.explanation += "\n\n" + teachingNotes[l.id];
const ordered = phases.flatMap((p) =>
  p.ids.map((id) => lessons.find((l) => l.id === id)!),
);
lessons.splice(0, lessons.length, ...ordered);
