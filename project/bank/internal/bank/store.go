// Package bank contains a concurrency-safe educational, in-memory ledger.
package bank

import (
	"context"
	"errors"
	"math"
	"strings"
	"sync"
)

var (
	ErrInvalid   = errors.New("invalid transaction")
	ErrNotFound  = errors.New("account not found")
	ErrForbidden = errors.New("forbidden")
	ErrFunds     = errors.New("insufficient funds")
	ErrConflict  = errors.New("idempotency key conflict")
)

type Account struct {
	ID      string `json:"id"`
	Owner   string `json:"-"`
	Balance int64  `json:"balance_cents"`
}
type Receipt struct {
	Key    string `json:"key"`
	From   string `json:"from"`
	To     string `json:"to"`
	Amount int64  `json:"amount_cents"`
}
type request struct {
	from, to string
	amount   int64
	receipt  Receipt
}
type Store struct {
	mu       sync.RWMutex
	accounts map[string]Account
	receipts map[string]request
}

func NewStore(accounts ...Account) *Store {
	s := &Store{accounts: make(map[string]Account), receipts: make(map[string]request)}
	for _, a := range accounts {
		if a.ID != "" && a.Owner != "" && a.Balance >= 0 {
			s.accounts[a.ID] = a
		}
	}
	return s
}
func (s *Store) Get(ctx context.Context, owner, id string) (Account, error) {
	if err := ctx.Err(); err != nil {
		return Account{}, err
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	a, ok := s.accounts[id]
	if !ok {
		return Account{}, ErrNotFound
	}
	if owner == "" || a.Owner != owner {
		return Account{}, ErrForbidden
	}
	return a, nil
}

// Transfer atomically moves integer cents and records a scoped idempotent receipt.
// It is durable only until process exit; the SQL migration illustrates persistence.
func (s *Store) Transfer(ctx context.Context, owner, from, to, key string, amount int64) (Receipt, error) {
	if owner == "" || from == "" || to == "" || key == "" || len(key) > 128 || from == to || amount <= 0 || strings.ContainsRune(owner+from+to+key, 0) {
		return Receipt{}, ErrInvalid
	}
	if err := ctx.Err(); err != nil {
		return Receipt{}, err
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := ctx.Err(); err != nil {
		return Receipt{}, err
	}
	a, ok := s.accounts[from]
	if !ok {
		return Receipt{}, ErrNotFound
	}
	if a.Owner != owner {
		return Receipt{}, ErrForbidden
	}
	b, ok := s.accounts[to]
	if !ok {
		return Receipt{}, ErrNotFound
	}
	scope := owner + "\x00" + key
	if previous, ok := s.receipts[scope]; ok {
		if previous.from != from || previous.to != to || previous.amount != amount {
			return Receipt{}, ErrConflict
		}
		return previous.receipt, nil
	}
	if a.Balance < amount {
		return Receipt{}, ErrFunds
	}
	if b.Balance > math.MaxInt64-amount {
		return Receipt{}, ErrInvalid
	}
	a.Balance -= amount
	b.Balance += amount
	receipt := Receipt{Key: key, From: from, To: to, Amount: amount}
	s.accounts[from] = a
	s.accounts[to] = b
	s.receipts[scope] = request{from: from, to: to, amount: amount, receipt: receipt}
	return receipt, nil
}
