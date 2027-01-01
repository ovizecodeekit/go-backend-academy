// These executable examples verify selected core lesson concepts independently
// from the browser simulations. Run with go test -v ./examples.
package examples

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"
)

func TestBufferedChannelDrain(t *testing.T) {
	ch := make(chan string, 2)
	ch <- "hello"
	ch <- "world"
	if got := <-ch; got != "hello" {
		t.Fatal(got)
	}
	ch <- "!"
	close(ch)
	if got, ok := <-ch; got != "world" || !ok {
		t.Fatal(got, ok)
	}
	if got, ok := <-ch; got != "!" || !ok {
		t.Fatal(got, ok)
	}
	if got, ok := <-ch; got != "" || ok {
		t.Fatal(got, ok)
	}
}
func TestContextAwareWorkerNormalCompletion(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	jobs := make(chan string, 3)
	results := make(chan string, 3)
	var wg sync.WaitGroup
	wg.Add(2)
	for range 2 {
		go func() {
			defer wg.Done()
			for {
				select {
				case <-ctx.Done():
					return
				case j, ok := <-jobs:
					if !ok {
						return
					}
					select {
					case results <- j:
					case <-ctx.Done():
						return
					}
				}
			}
		}()
	}
	for _, j := range []string{"a", "b", "c"} {
		jobs <- j
	}
	close(jobs)
	wg.Wait()
	close(results)
	seen := map[string]bool{}
	for j := range results {
		seen[j] = true
	}
	if len(seen) != 3 || ctx.Err() != nil {
		t.Fatalf("unexpected outcome: %v %v", seen, ctx.Err())
	}
}
func process(ctx context.Context, work time.Duration) error {
	timer := time.NewTimer(work)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-timer.C:
		return nil
	}
}
func TestCancellationDuringJob(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	if err := process(ctx, 2*time.Second); !errors.Is(err, context.DeadlineExceeded) {
		t.Fatal(err)
	}
	ctx, cancel = context.WithTimeout(context.Background(), time.Second)
	defer cancel()
	if err := process(ctx, time.Millisecond); err != nil {
		t.Fatal(err)
	}
}
func TestCanceledResultDelivery(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	results := make(chan string)
	done := make(chan struct{})
	go func() {
		defer close(done)
		select {
		case results <- "completed":
		case <-ctx.Done():
		}
	}()
	cancel()
	select {
	case <-done:
	case <-time.After(time.Second):
		t.Fatal("worker leaked on unconsumed results")
	}
}
func TestSelectClosedChannelDisabled(t *testing.T) {
	closed := make(chan string)
	close(closed)
	pending := make(chan string, 1)
	pending <- "ready"
	if _, ok := <-closed; ok {
		t.Fatal("closed channel still reports true")
	}
	closed = nil
	select {
	case <-closed:
		t.Fatal("nil channel unexpectedly ready")
	case got := <-pending:
		if got != "ready" {
			t.Fatal(got)
		}
	}
}
