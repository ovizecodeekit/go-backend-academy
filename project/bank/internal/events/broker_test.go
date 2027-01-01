package events

import (
	"context"
	"errors"
	"net"
	"testing"
	"time"
)

// A TCP peer accepts the connection but never performs AMQP handshaking.
// Parent cancellation should interrupt the handshake without waiting for the
// longer dial timeout. No external broker is required for this regression test.
func TestConsumeCancellationInterruptsHandshake(t *testing.T) {
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer listener.Close()
	accepted := make(chan net.Conn, 1)
	go func() {
		c, err := listener.Accept()
		if err == nil {
			accepted <- c
		}
	}()
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	done := make(chan error, 1)
	go func() {
		done <- ConsumeRabbit(ctx, "amqp://guest:guest@"+listener.Addr().String()+"/", nil)
	}()
	select {
	case conn := <-accepted:
		defer conn.Close()
	case <-time.After(3 * time.Second):
		t.Fatal("AMQP client did not connect")
	}
	cancel()
	select {
	case err := <-done:
		if !errors.Is(err, context.Canceled) {
			t.Fatalf("expected cancellation, got %v", err)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("cancellation did not interrupt handshake")
	}
}
