// Package events implements an at-least-once HTTP outbox relay and an
// idempotent consumer. It is a teaching example, not a general message broker.
package events

import (
	"bytes"
	"context"
	"crypto/subtle"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
)

type Event struct {
	ID      string          `json:"id"`
	Type    string          `json:"type"`
	Payload json.RawMessage `json:"payload"`
}
type Relay struct {
	DB         *sql.DB
	Client     *http.Client
	URL, Token string
	Publish    func(context.Context, Event) error
}

// One claims a single row with SKIP LOCKED. Network latency holds a transaction
// open, so callers must provide a bounded context and client timeout.
func (r Relay) One(ctx context.Context) (bool, error) {
	tx, err := r.DB.BeginTx(ctx, nil)
	if err != nil {
		return false, err
	}
	defer tx.Rollback()
	var e Event
	var payload []byte
	err = tx.QueryRowContext(ctx, "SELECT id,event_type,payload FROM outbox WHERE published_at IS NULL ORDER BY created_at,id LIMIT 1 FOR UPDATE SKIP LOCKED").Scan(&e.ID, &e.Type, &payload)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	e.Payload = payload
	if r.Publish != nil {
		if err = r.Publish(ctx, e); err != nil {
			return false, err
		}
	} else if err = r.httpPublish(ctx, e); err != nil {
		return false, err
	}
	if _, err = tx.ExecContext(ctx, "UPDATE outbox SET published_at=now() WHERE id=$1", e.ID); err != nil {
		return false, err
	}
	return true, tx.Commit()
}
func (r Relay) httpPublish(ctx context.Context, e Event) error {
	body, err := json.Marshal(e)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, r.URL, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+r.Token)
	res, err := r.Client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 4096))
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return fmt.Errorf("consumer status %d", res.StatusCode)
	}

	return nil
}
func Consumer(db *sql.DB, token string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /events", func(w http.ResponseWriter, r *http.Request) {
		if token == "" || subtle.ConstantTimeCompare([]byte(r.Header.Get("Authorization")), []byte("Bearer "+token)) != 1 {
			http.Error(w, "unauthorized", 401)
			return
		}
		var e Event
		dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192))
		dec.DisallowUnknownFields()
		if dec.Decode(&e) != nil || dec.Decode(new(any)) != io.EOF || len(e.ID) != 64 || e.Type != "transfer.completed" || !json.Valid(e.Payload) {
			http.Error(w, "invalid event", 400)
			return
		}
		// This durable insert is the side effect; repeated deliveries are harmless.
		if err := Record(r.Context(), db, e); err != nil {
			http.Error(w, "temporary error", 503)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
	return mux
}

func Record(ctx context.Context, db *sql.DB, e Event) error {
	_, err := db.ExecContext(ctx, "INSERT INTO received_events(id,payload) VALUES($1,$2::jsonb) ON CONFLICT(id) DO NOTHING", e.ID, string(e.Payload))
	return err
}
