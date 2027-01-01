package bank

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"testing"
)

func fixture() *Store {
	return NewStore(Account{ID: "a", Owner: "demo", Balance: 1000}, Account{ID: "b", Owner: "demo", Balance: 0})
}
func TestTransferAndReplay(t *testing.T) {
	s := fixture()
	ctx := context.Background()
	for range 2 {
		if _, err := s.Transfer(ctx, "demo", "a", "b", "same", 100); err != nil {
			t.Fatal(err)
		}
	}
	a, _ := s.Get(ctx, "demo", "a")
	b, _ := s.Get(ctx, "demo", "b")
	if a.Balance != 900 || b.Balance != 100 {
		t.Fatalf("balances: %v %v", a, b)
	}
	if _, err := s.Transfer(ctx, "demo", "a", "b", "same", 50); !errors.Is(err, ErrConflict) {
		t.Fatal(err)
	}
}
func TestConcurrentTransfers(t *testing.T) {
	s := fixture()
	ctx := context.Background()
	var wg sync.WaitGroup
	wg.Add(20)
	for i := range 20 {
		go func() {
			defer wg.Done()
			_, err := s.Transfer(ctx, "demo", "a", "b", fmt.Sprint(i), 100)
			if err != nil && !errors.Is(err, ErrFunds) {
				t.Error(err)
			}
		}()
	}
	wg.Wait()
	a, _ := s.Get(ctx, "demo", "a")
	b, _ := s.Get(ctx, "demo", "b")
	if a.Balance != 0 || b.Balance != 1000 {
		t.Fatalf("lost invariant: %v %v", a, b)
	}
}
func TestErrors(t *testing.T) {
	s := fixture()
	ctx := context.Background()
	if _, err := s.Transfer(ctx, "other", "a", "b", "x", 1); !errors.Is(err, ErrForbidden) {
		t.Fatal(err)
	}
	if _, err := s.Transfer(ctx, "demo", "a", "b", "x", 0); !errors.Is(err, ErrInvalid) {
		t.Fatal(err)
	}
	if _, err := s.Transfer(ctx, "demo", "a", "b", "x", 1001); !errors.Is(err, ErrFunds) {
		t.Fatal(err)
	}
	cancelled, cancel := context.WithCancel(ctx)
	cancel()
	if _, err := s.Transfer(cancelled, "demo", "a", "b", "x", 1); !errors.Is(err, context.Canceled) {
		t.Fatal(err)
	}
}
