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
	mode := os.Getenv("EVENT_MODE")
	if dsn == "" || ((mode == "consumer" || mode == "relay") && token == "") {
		slog.Error("DATABASE_URL and HTTP event token configuration required")
		os.Exit(1)
	}
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		slog.Error("database configuration")
		os.Exit(1)
	}
	defer db.Close()
	db.SetMaxOpenConns(8)
	switch mode {
	case "rabbit-consumer":
		url := os.Getenv("AMQP_URL")
		if url == "" {
			slog.Error("AMQP_URL required")
			os.Exit(1)
		}
		delay := time.Second
		for ctx.Err() == nil {
			err := events.ConsumeRabbit(ctx, url, db)
			if ctx.Err() != nil {
				return
			}
			slog.Warn("broker consumer disconnected", "error", err)
			pause(ctx, delay)
			delay = min(delay*2, 30*time.Second)
		}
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
	case "relay", "rabbit-relay":
		url := os.Getenv("EVENT_URL")
		if mode == "relay" && url == "" {
			slog.Error("EVENT_URL required")
			os.Exit(1)
		}
		relay := events.Relay{DB: db, Token: token, URL: url, Client: &http.Client{Timeout: 3 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
		if mode == "rabbit-relay" {
			broker := os.Getenv("AMQP_URL")
			if broker == "" {
				slog.Error("AMQP_URL required")
				os.Exit(1)
			}
			relay.Publish = func(ctx context.Context, e events.Event) error { return events.PublishRabbit(ctx, broker, e) }
		}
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
		slog.Error("EVENT_MODE must be consumer, relay, rabbit-consumer or rabbit-relay")
		os.Exit(1)
	}
}

func pause(ctx context.Context, d time.Duration) {
	timer := time.NewTimer(d)
	defer timer.Stop()
	select {
	case <-ctx.Done():
	case <-timer.C:
	}
}
