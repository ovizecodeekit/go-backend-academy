package main

import (
	"context"
	"database/sql"
	"errors"
	"example.com/academy/bank/internal/auth"
	"example.com/academy/bank/internal/bank"
	"example.com/academy/bank/internal/httpapi"
	"example.com/academy/bank/internal/postgres"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	api := httpapi.API{}
	if dsn := os.Getenv("DATABASE_URL"); dsn != "" {
		secret := []byte(os.Getenv("JWT_SECRET"))
		if len(secret) < 32 {
			slog.Error("JWT_SECRET must contain at least 32 random bytes")
			os.Exit(1)
		}
		db, err := sql.Open("postgres", dsn)
		if err != nil {
			slog.Error("database configuration")
			os.Exit(1)
		}
		defer db.Close()
		db.SetMaxOpenConns(12)
		db.SetMaxIdleConns(4)
		db.SetConnMaxLifetime(30 * time.Minute)
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		err = db.PingContext(ctx)
		cancel()
		if err != nil {
			slog.Error("database unavailable")
			os.Exit(1)
		}
		api.Store = postgres.Store{DB: db}
		api.Identity = &auth.Service{DB: db, Secret: secret}
		api.Ready = db.PingContext
	} else {
		api.DemoToken = os.Getenv("DEMO_TOKEN")
		if api.DemoToken == "" {
			slog.Error("DEMO_TOKEN required in memory mode")
			os.Exit(1)
		}
		api.Store = bank.NewStore(bank.Account{ID: "a", Owner: "demo", Balance: 10000}, bank.Account{ID: "b", Owner: "demo", Balance: 0})
	}
	srv := &http.Server{Addr: ":8080", Handler: api.Handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 10 * time.Second, IdleTimeout: 30 * time.Second}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	errs := make(chan error, 1)
	go func() { errs <- srv.ListenAndServe() }()
	select {
	case err := <-errs:
		if !errors.Is(err, http.ErrServerClosed) {
			slog.Error("serve", "error", err)
			os.Exit(1)
		}
	case <-ctx.Done():
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := srv.Shutdown(shutdown); err != nil {
			slog.Error("shutdown", "error", err)
			_ = srv.Close()
		}
	}
}
