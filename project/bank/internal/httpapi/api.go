// Package httpapi exposes the educational ledger using net/http.
package httpapi

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"example.com/academy/bank/internal/auth"
	"example.com/academy/bank/internal/bank"
	"io"
	"net/http"
	"strings"
	"time"
)

type Ledger interface {
	Get(context.Context, string, string) (bank.Account, error)
	Transfer(context.Context, string, string, string, string, int64) (bank.Receipt, error)
}
type API struct {
	Store     Ledger
	DemoToken string
	Identity  *auth.Service
	Ready     func(context.Context) error
}

func (a API) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) { write(w, 200, map[string]string{"status": "ok"}) })
	mux.HandleFunc("GET /ready", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), time.Second)
		defer cancel()
		if a.Ready != nil && a.Ready(ctx) != nil {
			write(w, 503, map[string]string{"status": "unavailable"})
			return
		}
		write(w, 200, map[string]string{"status": "ready"})
	})
	if a.Identity != nil {
		// Bound expensive password operations; this is not a distributed rate limiter.
		slots := make(chan struct{}, 4)
		credentials := func(register bool) http.HandlerFunc {
			return func(w http.ResponseWriter, r *http.Request) {
				select {
				case slots <- struct{}{}:
					defer func() { <-slots }()
				default:
					write(w, 429, map[string]string{"error": "try again"})
					return
				}
				var req struct {
					User     string `json:"user"`
					Password string `json:"password"`
				}
				if !decode(w, r, &req) {
					fail(w, bank.ErrInvalid)
					return
				}
				if register {
					err := a.Identity.Register(r.Context(), req.User, req.Password)
					if errors.Is(err, auth.ErrRegistration) {
						write(w, 400, map[string]string{"error": "registration failed"})
						return
					}
					if err != nil {
						fail(w, err)
						return
					}
					write(w, 201, map[string]string{"account_id": "user-" + req.User})
					return
				}
				token, err := a.Identity.Login(r.Context(), req.User, req.Password)
				if errors.Is(err, auth.ErrCredentials) {
					write(w, 401, map[string]string{"error": "invalid credentials"})
					return
				}
				if err != nil {
					fail(w, err)
					return
				}
				session, err := a.Identity.StartSession(r.Context(), req.User, token)
				if err != nil {
					fail(w, err)
					return
				}
				w.Header().Set("Cache-Control", "no-store")
				write(w, 200, session)
			}
		}
		mux.HandleFunc("POST /register", credentials(true))
		mux.HandleFunc("POST /login", credentials(false))
		mux.HandleFunc("POST /refresh", func(w http.ResponseWriter, r *http.Request) {
			var req struct {
				Token string `json:"refresh_token"`
			}
			if !decode(w, r, &req) {
				fail(w, bank.ErrInvalid)
				return
			}
			session, err := a.Identity.Rotate(r.Context(), req.Token)
			if errors.Is(err, auth.ErrCredentials) {
				write(w, 401, map[string]string{"error": "invalid session"})
				return
			}
			if err != nil {
				fail(w, err)
				return
			}
			w.Header().Set("Cache-Control", "no-store")
			write(w, 200, session)
		})
		mux.HandleFunc("POST /logout", func(w http.ResponseWriter, r *http.Request) {
			var req struct {
				Token string `json:"refresh_token"`
			}
			if !decode(w, r, &req) {
				fail(w, bank.ErrInvalid)
				return
			}
			if err := a.Identity.Logout(r.Context(), req.Token); err != nil {
				fail(w, err)
				return
			}
			w.Header().Set("Cache-Control", "no-store")
			w.WriteHeader(204)
		})
	}
	mux.HandleFunc("GET /accounts/{id}", a.authorize(func(w http.ResponseWriter, r *http.Request, owner string) {
		account, err := a.Store.Get(r.Context(), owner, r.PathValue("id"))
		if err != nil {
			fail(w, err)
			return
		}
		write(w, 200, account)
	}))
	mux.HandleFunc("POST /transfers", a.authorize(func(w http.ResponseWriter, r *http.Request, owner string) {
		var req struct {
			From   string `json:"from"`
			To     string `json:"to"`
			Amount int64  `json:"amount_cents"`
		}
		if !decode(w, r, &req) {
			fail(w, bank.ErrInvalid)
			return
		}
		receipt, err := a.Store.Transfer(r.Context(), owner, req.From, req.To, r.Header.Get("Idempotency-Key"), req.Amount)
		if err != nil {
			fail(w, err)
			return
		}
		write(w, 200, receipt)
	}))
	return mux
}
func decode(w http.ResponseWriter, r *http.Request, value any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	return dec.Decode(value) == nil && dec.Decode(new(any)) == io.EOF
}
func (a API) authorize(next func(http.ResponseWriter, *http.Request, string)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		token := r.Header.Get("Authorization")
		w.Header().Set("Cache-Control", "no-store")
		if a.Identity != nil {
			if raw, ok := strings.CutPrefix(token, "Bearer "); ok {
				if owner, err := a.Identity.Verify(raw, time.Now()); err == nil {
					next(w, r, owner)
					return
				}
			}
		} else if a.DemoToken != "" && subtle.ConstantTimeCompare([]byte(token), []byte("Bearer "+a.DemoToken)) == 1 {
			next(w, r, "demo")
			return
		}
		w.Header().Set("WWW-Authenticate", "Bearer")
		write(w, 401, map[string]string{"error": "unauthorized"})
	}
}
func write(w http.ResponseWriter, status int, value any) {
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
func fail(w http.ResponseWriter, err error) {
	status, message := 500, "internal error"
	switch {
	case errors.Is(err, bank.ErrInvalid):
		status, message = 400, "invalid request"
	case errors.Is(err, bank.ErrNotFound):
		status, message = 404, "not found"
	case errors.Is(err, bank.ErrForbidden):
		status, message = 403, "forbidden"
	case errors.Is(err, bank.ErrFunds):
		status, message = 409, "insufficient funds"
	case errors.Is(err, bank.ErrConflict):
		status, message = 409, "idempotency conflict"
	case errors.Is(err, context.DeadlineExceeded):
		status, message = 504, "deadline exceeded"
	case errors.Is(err, context.Canceled):
		status, message = 408, "request canceled"
	}
	write(w, status, map[string]string{"error": message})
}
