// Package postgres implements the ledger contract using a PostgreSQL transaction.
package postgres

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"math"
	"strings"

	"example.com/academy/bank/internal/bank"
	_ "github.com/lib/pq"
)

type Store struct{ DB *sql.DB }

func (s Store) Get(ctx context.Context, owner, id string) (bank.Account, error) {
	var a bank.Account
	err := s.DB.QueryRowContext(ctx, "SELECT id,owner_id,balance_cents FROM accounts WHERE id=$1", id).Scan(&a.ID, &a.Owner, &a.Balance)
	if errors.Is(err, sql.ErrNoRows) {
		return a, bank.ErrNotFound
	}
	if err != nil {
		return a, err
	}
	if owner == "" || a.Owner != owner {
		return bank.Account{}, bank.ErrForbidden
	}
	return a, nil
}

// Transfer serializes a single owner's idempotency key, then locks accounts in
// stable order. The receipt, balances and outbox event commit together.
func (s Store) Transfer(ctx context.Context, owner, from, to, key string, amount int64) (bank.Receipt, error) {
	var empty bank.Receipt
	if owner == "" || from == "" || to == "" || key == "" || len(key) > 128 || from == to || amount <= 0 || strings.ContainsRune(owner+from+to+key, 0) {
		return empty, bank.ErrInvalid
	}
	tx, err := s.DB.BeginTx(ctx, nil)
	if err != nil {
		return empty, err
	}
	defer tx.Rollback()
	// A hash collision only causes unnecessary serialization, not incorrect results.
	if _, err = tx.ExecContext(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1,0))", owner+":"+key); err != nil {
		return empty, err
	}
	var previous bank.Receipt
	err = tx.QueryRowContext(ctx, "SELECT idem_key,from_account,to_account,amount_cents FROM transfers WHERE owner_id=$1 AND idem_key=$2", owner, key).Scan(&previous.Key, &previous.From, &previous.To, &previous.Amount)
	if err == nil {
		if previous.From != from || previous.To != to || previous.Amount != amount {
			return empty, bank.ErrConflict
		}
		return previous, tx.Commit()
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return empty, err
	}
	rows, err := tx.QueryContext(ctx, "SELECT id,owner_id,balance_cents FROM accounts WHERE id IN ($1,$2) ORDER BY id FOR UPDATE", from, to)
	if err != nil {
		return empty, err
	}
	accounts := map[string]bank.Account{}
	for rows.Next() {
		var a bank.Account
		if err = rows.Scan(&a.ID, &a.Owner, &a.Balance); err != nil {
			rows.Close()
			return empty, err
		}
		accounts[a.ID] = a
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return empty, err
	}
	a, aok := accounts[from]
	b, bok := accounts[to]
	if !aok || !bok {
		return empty, bank.ErrNotFound
	}
	if a.Owner != owner {
		return empty, bank.ErrForbidden
	}
	if a.Balance < amount {
		return empty, bank.ErrFunds
	}
	if b.Balance > math.MaxInt64-amount {
		return empty, bank.ErrInvalid
	}
	if _, err = tx.ExecContext(ctx, "UPDATE accounts SET balance_cents=CASE WHEN id=$1 THEN balance_cents-$3 ELSE balance_cents+$3 END WHERE id IN ($1,$2)", from, to, amount); err != nil {
		return empty, err
	}
	receipt := bank.Receipt{Key: key, From: from, To: to, Amount: amount}
	if _, err = tx.ExecContext(ctx, "INSERT INTO transfers(owner_id,idem_key,from_account,to_account,amount_cents) VALUES($1,$2,$3,$4,$5)", owner, key, from, to, amount); err != nil {
		return empty, err
	}
	payload, err := json.Marshal(receipt)
	if err != nil {
		return empty, err
	}
	digest := sha256.Sum256([]byte(owner + "\x00" + key))
	if _, err = tx.ExecContext(ctx, "INSERT INTO outbox(id,event_type,payload) VALUES($1,'transfer.completed',$2::jsonb)", hex.EncodeToString(digest[:]), string(payload)); err != nil {
		return empty, err
	}
	if err = tx.Commit(); err != nil {
		return empty, err
	}
	return receipt, nil
}
