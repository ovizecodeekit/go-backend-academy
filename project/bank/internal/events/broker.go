package events

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net"
	"time"

	amqp "github.com/rabbitmq/amqp091-go"
)

const Queue = "academy.transfers"
const DeadLetterQueue = "academy.transfers.invalid"

func declare(ch *amqp.Channel) error {
	if _, err := ch.QueueDeclare(DeadLetterQueue, true, false, false, false, nil); err != nil {
		return err
	}
	_, err := ch.QueueDeclare(Queue, true, false, false, false, amqp.Table{"x-dead-letter-exchange": "", "x-dead-letter-routing-key": DeadLetterQueue})
	return err
}

// Each instructional publish uses one short-lived connection, bounded by the
// context deadline even though the AMQP library's Publish context is not honored.
// A real high-throughput relay should pool/reconnect channels efficiently.
func PublishRabbit(ctx context.Context, url string, e Event) error {
	deadline, ok := ctx.Deadline()
	if !ok {
		return errors.New("publish requires deadline")
	}
	var socket net.Conn
	cfg := amqp.Config{Dial: func(network, addr string) (net.Conn, error) {
		c, err := (&net.Dialer{}).DialContext(ctx, network, addr)
		if err != nil {
			return nil, err
		}
		socket = c
		err = c.SetDeadline(deadline)
		if err != nil {
			c.Close()
			return nil, err
		}
		return c, nil
	}}
	conn, err := amqp.DialConfig(url, cfg)
	if err != nil {
		return err
	}
	defer func() { _ = conn.CloseDeadline(time.Now().Add(time.Second)) }()
	// AMQP clears the handshake deadline; reapply for publish/channel calls.
	if err = socket.SetDeadline(deadline); err != nil {
		return err
	}
	ch, err := conn.Channel()
	if err != nil {
		return err
	}
	if err = declare(ch); err != nil {
		return err
	}
	if err = ch.Confirm(false); err != nil {
		return err
	}
	returned := ch.NotifyReturn(make(chan amqp.Return, 1))
	body, err := json.Marshal(e)
	if err != nil {
		return err
	}
	confirm, err := ch.PublishWithDeferredConfirm("", Queue, true, false, amqp.Publishing{ContentType: "application/json", DeliveryMode: amqp.Persistent, MessageId: e.ID, Body: body})
	if err != nil {
		return err
	}
	ack, err := confirm.WaitContext(ctx)
	if err != nil {
		return err
	}
	if !ack {
		return errors.New("broker rejected publish")
	}
	select {
	case ret, ok := <-returned:
		if ok {
			return errors.New("message unroutable: " + ret.ReplyText)
		}
	default:
	}
	return nil
}

// ConsumeRabbit delivers one active consumer session. The caller reconnects
// with bounded backoff. Ack happens only after the durable consumer insert.
func ConsumeRabbit(ctx context.Context, url string, db *sql.DB) (retErr error) {
	// Canceling a consumer must interrupt AMQP handshake, RPC and Ack calls,
	// not just the select waiting for deliveries. Closing the underlying
	// connection also requeues unacknowledged deliveries at the broker.
	var socket net.Conn
	var stopCancel func() bool
	defer func() {
		if socket != nil {
			_ = socket.Close()
		}
		if stopCancel != nil {
			stopCancel()
		}
		if ctx.Err() != nil {
			retErr = ctx.Err()
		}
	}()
	cfg := amqp.Config{Dial: func(network, addr string) (net.Conn, error) {
		c, err := (&net.Dialer{Timeout: 5 * time.Second}).DialContext(ctx, network, addr)
		if err != nil {
			return nil, err
		}
		socket = c
		stopCancel = context.AfterFunc(ctx, func() { _ = c.Close() })
		if err := c.SetDeadline(time.Now().Add(5 * time.Second)); err != nil {
			_ = c.Close()
			return nil, err
		}
		return c, nil
	}}
	conn, err := amqp.DialConfig(url, cfg)
	if err != nil {
		return err
	}
	defer func() {
		if ctx.Err() != nil {
			// The cancellation callback also closes the socket. Do not wait
			// for a graceful AMQP close handshake on a canceled connection.
			_ = socket.Close()
			return
		}
		_ = conn.CloseDeadline(time.Now().Add(time.Second))
	}()
	// The library clears the handshake deadline. Bound setup RPCs separately.
	if err = socket.SetDeadline(time.Now().Add(5 * time.Second)); err != nil {
		return err
	}
	ch, err := conn.Channel()
	if err != nil {
		return err
	}
	// Connection teardown closes all channels. Avoid a separate channel.Close
	// RPC racing against cancellation and waiting for a broker acknowledgement.
	if err = declare(ch); err != nil {
		return err
	}
	if err = ch.Qos(1, 0, false); err != nil {
		return err
	}
	messages, err := ch.Consume(Queue, "", false, false, false, false, nil)
	if err != nil {
		return err
	}
	if err = socket.SetDeadline(time.Time{}); err != nil {
		return err
	}
	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case m, ok := <-messages:
			if !ok {
				return errors.New("broker consumer disconnected")
			}
			var e Event
			dec := json.NewDecoder(bytes.NewReader(m.Body))
			dec.DisallowUnknownFields()
			if len(m.Body) > 8192 || dec.Decode(&e) != nil || dec.Decode(new(any)) != io.EOF || len(e.ID) != 64 || e.ID != m.MessageId || e.Type != "transfer.completed" || !json.Valid(e.Payload) {
				if err = m.Reject(false); err != nil {
					return err
				}
				continue
			}
			work, cancel := context.WithTimeout(ctx, 3*time.Second)
			err = Record(work, db, e)
			cancel()
			if err != nil {
				_ = m.Nack(false, true)
				return err
			} // reconnect backoff limits transient failure loop
			if err = m.Ack(false); err != nil {
				return err
			}
		}
	}
}
