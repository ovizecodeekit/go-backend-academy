package main

import (
	"context"
	"database/sql"
	"errors"
	"example.com/academy/bank/internal/events"
	_ "github.com/lib/pq"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	token := os.Getenv("EVENT_TOKEN")
	dsn := os.Getenv("DATABASE_URL")
	if token == "" || dsn == "" {
		slog.Error("EVENT_TOKEN and DATABASE_URL required")
		os.Exit(1)
	}
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		slog.Error("database configuration")
		os.Exit(1)
	}
	defer db.Close()
	db.SetMaxOpenConns(8)
	switch os.Getenv("EVENT_MODE") {
	case "consumer":
		srv := &http.Server{Addr: ":8081", Handler: events.Consumer(db, token), ReadHeaderTimeout: 3 * time.Second, ReadTimeout: 5 * time.Second, WriteTimeout: 5 * time.Second}
		done := make(chan error, 1)
		go func() { done <- srv.ListenAndServe() }()
		select {
		case err = <-done:
			if !errors.Is(err, http.ErrServerClosed) {
				slog.Error("consumer stopped")
				os.Exit(1)
			}
		case <-ctx.Done():
			shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			defer cancel()
			_ = srv.Shutdown(shutdown)
		}
	case "relay":
		url := os.Getenv("EVENT_URL")
		if url == "" {
			slog.Error("EVENT_URL required")
			os.Exit(1)
		}
		relay := events.Relay{DB: db, Token: token, URL: url, Client: &http.Client{Timeout: 3 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
		delay := time.Second
		for ctx.Err() == nil {
			attempt, cancel := context.WithTimeout(ctx, 5*time.Second)
			sent, err := relay.One(attempt)
			cancel()
			if err != nil {
				slog.Warn("delivery failed", "error", err)
				delay = min(delay*2, 30*time.Second)
			} else if sent {
				delay = time.Second
				continue
			} else {
				delay = time.Second
			}
			timer := time.NewTimer(delay)
			select {
			case <-ctx.Done():
				timer.Stop()
			case <-timer.C:
			}
		}
	default:
		slog.Error("EVENT_MODE must be consumer or relay")
		os.Exit(1)
	}
}
