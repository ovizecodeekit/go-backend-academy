package postgres_test

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"example.com/academy/bank/internal/auth"
	"example.com/academy/bank/internal/bank"
	"example.com/academy/bank/internal/events"
	"example.com/academy/bank/internal/httpapi"
	"example.com/academy/bank/internal/postgres"
)

func TestPersistentFlow(t *testing.T) {
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL not set (requires disposable database)")
	}
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	migration, err := os.ReadFile("../../migrations/001.sql")
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.ExecContext(ctx, string(migration)); err != nil {
		t.Fatal(err)
	}
	// Unique test identities avoid deleting or changing unrelated rows.
	suffix := fmt.Sprintf("%d", time.Now().UnixNano())
	alice, bob := "alice"+suffix, "bob"+suffix
	a, b := "user-"+alice, "user-"+bob
	identity := auth.Service{DB: db, Secret: []byte(strings.Repeat("a", 32))}
	ledger := postgres.Store{DB: db}
	h := httpapi.API{Store: ledger, Identity: &identity, Ready: db.PingContext}.Handler()
	call := func(method, path, body, token, key string, want int) *httptest.ResponseRecorder {
		t.Helper()
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		r.Header.Set("Authorization", "Bearer "+token)
		r.Header.Set("Idempotency-Key", key)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != want {
			t.Fatalf("%s %s got %d want %d: %s", method, path, w.Code, want, w.Body.String())
		}
		return w
	}
	credentials := func(user string) string { return fmt.Sprintf(`{"user":%q,"password":"long-test-password"}`, user) }
	call("POST", "/register", credentials(alice), "", "", 201)
	call("POST", "/register", credentials(bob), "", "", 201)
	call("POST", "/register", credentials(alice), "", "", 400)
	call("POST", "/login", `{"user":"unknown","password":"bad-password"}`, "", "", 401)
	token := func(user string) string {
		w := call("POST", "/login", credentials(user), "", "", 200)
		var v map[string]string
		if err := json.Unmarshal(w.Body.Bytes(), &v); err != nil {
			t.Fatal(err)
		}
		return v["access_token"]
	}
	at, bt := token(alice), token(bob)
	// Refresh rotation, replay revocation, and explicit logout.
	loginResponse := call("POST", "/login", credentials(alice), "", "", 200)
	var session auth.Session
	if err := json.Unmarshal(loginResponse.Body.Bytes(), &session); err != nil || session.RefreshToken == "" {
		t.Fatalf("bad session: %v", err)
	}
	payloadFor := func(token string) string { return fmt.Sprintf(`{"refresh_token":%q}`, token) }
	refreshed := call("POST", "/refresh", payloadFor(session.RefreshToken), "", "", 200)
	var next auth.Session
	if err := json.Unmarshal(refreshed.Body.Bytes(), &next); err != nil || next.RefreshToken == session.RefreshToken {
		t.Fatalf("rotation failed: %v", err)
	}
	call("POST", "/refresh", payloadFor(session.RefreshToken), "", "", 401)
	call("POST", "/refresh", payloadFor(next.RefreshToken), "", "", 401)
	loginResponse = call("POST", "/login", credentials(alice), "", "", 200)
	if err := json.Unmarshal(loginResponse.Body.Bytes(), &session); err != nil {
		t.Fatal(err)
	}
	call("POST", "/logout", payloadFor(session.RefreshToken), "", "", 204)
	call("POST", "/refresh", payloadFor(session.RefreshToken), "", "", 401)

	call("GET", "/accounts/"+a, "", bt, "", 403)
	call("GET", "/accounts/"+a, "", at, "", 200)
	body := fmt.Sprintf(`{"from":%q,"to":%q,"amount_cents":100}`, a, b)
	call("POST", "/transfers", body, at, "first", 200)
	call("POST", "/transfers", body, at, "first", 200)
	call("POST", "/transfers", body, bt, "x", 403)
	if _, err = ledger.Transfer(ctx, alice, a, b, "first", 200); !errors.Is(err, bank.ErrConflict) {
		t.Fatalf("expected conflict: %v", err)
	}
	var wg sync.WaitGroup
	for i := range 15 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, e := ledger.Transfer(ctx, alice, a, b, fmt.Sprintf("concurrent-%d", i), 1000)
			if e != nil && !errors.Is(e, bank.ErrFunds) {
				t.Error(e)
			}
		}()
	}
	wg.Wait()
	aa, err := ledger.Get(ctx, alice, a)
	if err != nil {
		t.Fatal(err)
	}
	bb, err := ledger.Get(ctx, bob, b)
	if err != nil {
		t.Fatal(err)
	}
	if aa.Balance != 900 || bb.Balance != 19100 {
		t.Fatalf("unexpected balances: %v %v", aa, bb)
	}
	var count int
	if err = db.QueryRowContext(ctx, "SELECT count(*) FROM transfers WHERE owner_id=$1", alice).Scan(&count); err != nil || count != 10 {
		t.Fatalf("receipt count=%d err=%v", count, err)
	}
	// Simulate failed then successful external delivery; receipt remains durable.
	unavailable := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(503) }))
	relay := events.Relay{DB: db, Client: &http.Client{Timeout: time.Second}, URL: unavailable.URL, Token: "test"}
	if sent, e := relay.One(ctx); e == nil || sent {
		t.Fatalf("failed delivery acknowledged: %v %v", sent, e)
	}
	unavailable.Close()
	consumer := httptest.NewServer(events.Consumer(db, "test"))
	defer consumer.Close()
	relay.URL = consumer.URL + "/events"
	for {
		sent, e := relay.One(ctx)
		if e != nil {
			t.Fatal(e)
		}
		if !sent {
			break
		}
	}
	var id, typ, payload string
	if err = db.QueryRowContext(ctx, "SELECT id,event_type,payload FROM outbox WHERE payload->>'from'=$1 LIMIT 1", a).Scan(&id, &typ, &payload); err != nil {
		t.Fatal(err)
	}
	event, _ := json.Marshal(events.Event{ID: id, Type: typ, Payload: json.RawMessage(payload)})
	for range 2 {
		req, _ := http.NewRequestWithContext(ctx, "POST", relay.URL, strings.NewReader(string(event)))
		req.Header.Set("Authorization", "Bearer test")
		res, e := relay.Client.Do(req)
		if e != nil {
			t.Fatal(e)
		}
		res.Body.Close()
		if res.StatusCode != 204 {
			t.Fatal(res.StatusCode)
		}
	}
	if err = db.QueryRowContext(ctx, "SELECT count(*) FROM received_events WHERE id=$1", id).Scan(&count); err != nil || count != 1 {
		t.Fatalf("dedup failed: %d %v", count, err)
	}
	if err = db.QueryRowContext(ctx, "SELECT count(*) FROM outbox WHERE payload->>'from'=$1 AND published_at IS NOT NULL", a).Scan(&count); err != nil || count != 10 {
		t.Fatalf("outbox count=%d err=%v", count, err)
	}
}
