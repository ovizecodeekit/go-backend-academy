package httpapi

import (
	"example.com/academy/bank/internal/bank"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestEndpoints(t *testing.T) {
	s := bank.NewStore(bank.Account{ID: "a", Owner: "demo", Balance: 100}, bank.Account{ID: "b", Owner: "demo", Balance: 0})
	h := API{Store: s, DemoToken: "test-token"}.Handler()
	cases := []struct {
		method, path, body, token, key string
		status                         int
	}{
		{"GET", "/health", "", "", "", 200},
		{"GET", "/accounts/a", "", "", "", 401},
		{"GET", "/accounts/a", "", "test-token", "", 200},
		{"POST", "/transfers", `{"from":"a","to":"b","amount_cents":50}`, "test-token", "one", 200},
		{"POST", "/transfers", `{"from":"a","to":"b","amount_cents":50}`, "test-token", "one", 200},
		{"POST", "/transfers", `{"from":"a","to":"b","amount_cents":51}`, "test-token", "two", 409},
		{"POST", "/transfers", `{}`, "test-token", "three", 400},
		{"POST", "/transfers", `{"from":"a","to":"b","amount_cents":1} {}`, "test-token", "four", 400},
	}
	for _, c := range cases {
		r := httptest.NewRequest(c.method, c.path, strings.NewReader(c.body))
		if c.token != "" {
			r.Header.Set("Authorization", "Bearer "+c.token)
		}
		r.Header.Set("Idempotency-Key", c.key)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != c.status {
			t.Fatalf("%s %s: %d want %d body %s", c.method, c.path, w.Code, c.status, w.Body.String())
		}
	}
}

var _ http.Handler = API{}.Handler()
