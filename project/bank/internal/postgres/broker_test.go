package postgres_test

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"example.com/academy/bank/internal/events"
	"fmt"
	amqp "github.com/rabbitmq/amqp091-go"
	"os"
	"testing"
	"time"
)

func TestRabbitOutboxDelivery(t *testing.T) {
	dsn, url := os.Getenv("TEST_DATABASE_URL"), os.Getenv("TEST_AMQP_URL")
	if dsn == "" || url == "" {
		t.Skip("requires disposable PostgreSQL and RabbitMQ")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 45*time.Second)
	defer cancel()
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	migration, err := os.ReadFile("../../migrations/001.sql")
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.ExecContext(ctx, string(migration)); err != nil {
		t.Fatal(err)
	}
	digest := sha256.Sum256([]byte(fmt.Sprint(time.Now().UnixNano())))
	id := hex.EncodeToString(digest[:])
	e := events.Event{ID: id, Type: "transfer.completed", Payload: json.RawMessage(`{"amount_cents":500}`)}
	if _, err = db.ExecContext(ctx, "INSERT INTO outbox(id,event_type,payload) VALUES($1,$2,$3::jsonb)", id, e.Type, string(e.Payload)); err != nil {
		t.Fatal(err)
	}
	relay := events.Relay{DB: db, Publish: func(ctx context.Context, e events.Event) error { return events.PublishRabbit(ctx, url, e) }}
	// Retry broker startup, then verify a real confirmed publish and outbox mark.
	for {
		attempt, stop := context.WithTimeout(ctx, 5*time.Second)
		sent, err := relay.One(attempt)
		stop()
		if err == nil && sent {
			break
		}
		if ctx.Err() != nil {
			t.Fatalf("broker publish failed: %v", err)
		}
		time.Sleep(500 * time.Millisecond)
	}
	// Publish duplicate delivery of the same event to prove idempotent consumption.
	attempt, stop := context.WithTimeout(ctx, 5*time.Second)
	err = events.PublishRabbit(attempt, url, e)
	stop()
	if err != nil {
		t.Fatal(err)
	}
	consumeCtx, end := context.WithCancel(ctx)
	defer end()
	done := make(chan error, 1)
	go func() { done <- events.ConsumeRabbit(consumeCtx, url, db) }()
	wait := time.NewTicker(100 * time.Millisecond)
	defer wait.Stop()
	for {
		var n int
		if err = db.QueryRowContext(ctx, "SELECT count(*) FROM received_events WHERE id=$1", id).Scan(&n); err != nil {
			t.Fatal(err)
		}
		if n == 1 {
			break
		}
		select {
		case err := <-done:
			t.Fatalf("consumer stopped: %v", err)
		case <-ctx.Done():
			t.Fatal("timed out waiting for event")
		case <-wait.C:
		}
	}
	// Give the second delivery time to be acknowledged; check DB stays at one.
	connection, err := amqp.Dial(url)
	if err != nil {
		t.Fatal(err)
	}
	defer connection.Close()
	channel, err := connection.Channel()
	if err != nil {
		t.Fatal(err)
	}
	defer channel.Close()
	for {
		q, err := channel.QueueInspect(events.Queue)
		if err != nil {
			t.Fatal(err)
		}
		if q.Messages == 0 {
			break
		}
		select {
		case <-ctx.Done():
			t.Fatal("queue did not drain")
		case <-wait.C:
		}
	}
	var n int
	if err = db.QueryRowContext(ctx, "SELECT count(*) FROM received_events WHERE id=$1", id).Scan(&n); err != nil || n != 1 {
		t.Fatalf("dedup count=%d err=%v", n, err)
	}
	if err = db.QueryRowContext(ctx, "SELECT count(*) FROM outbox WHERE id=$1 AND published_at IS NOT NULL", id).Scan(&n); err != nil || n != 1 {
		t.Fatalf("published count=%d err=%v", n, err)
	}
	end()
	select {
	case err := <-done:
		if !errors.Is(err, context.Canceled) {
			t.Fatalf("consumer shutdown error: %v", err)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("consumer did not stop")
	}
}
