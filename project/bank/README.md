# Bank Account capstone: runnable educational reference

A Go 1.25 teaching application with two modes: an in-memory ledger for learning
concurrency and a persistent PostgreSQL ledger for integration and architecture.
All balances represent fictional integer cents. **Not real banking software.**

## Run the memory mode

```sh
go test -race ./...
DEMO_TOKEN=local-demo go run ./cmd/api
curl -H 'Authorization: Bearer local-demo' http://localhost:8080/accounts/a
curl -X POST http://localhost:8080/transfers -H 'Authorization: Bearer local-demo' -H 'Idempotency-Key: example-1' -H 'Content-Type: application/json' -d '{"from":"a","to":"b","amount_cents":500}'
```

## Persistent mode

From this directory with Docker Compose installed:

```sh
export JWT_SECRET=$(openssl rand -hex 32)
export EVENT_TOKEN=$(openssl rand -hex 32)
docker compose up --build
```

The stack starts a database, migrates a fresh data volume, and runs the API,
relay and consumer as separate processes. The API is exposed only on localhost.
To update an existing development database, apply the SQL yourself; the database
initialization hook only runs on a fresh volume.

Create two fictional users and obtain an access token. Each gets a practice
account with 10,000 cents. Passwords below are disposable examples.

```sh
curl -X POST localhost:8080/register -H 'Content-Type: application/json' -d '{"user":"alice","password":"local-alice-demo-password"}'
curl -X POST localhost:8080/register -H 'Content-Type: application/json' -d '{"user":"bob","password":"local-bob-demo-password"}'
TOKEN=$(curl -fsS -X POST localhost:8080/login -H 'Content-Type: application/json' -d '{"user":"alice","password":"local-alice-demo-password"}' | jq -r .access_token)
curl -H "Authorization: Bearer $TOKEN" localhost:8080/accounts/user-alice
curl -X POST localhost:8080/transfers -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Idempotency-Key: transfer-1' -d '{"from":"user-alice","to":"user-bob","amount_cents":500}'
# Repeat the same request/key: the balance is not deducted again.
curl -H "Authorization: Bearer $TOKEN" localhost:8080/accounts/user-alice
docker compose exec db psql -U academy -d academy -c 'SELECT id, published_at FROM outbox;'
docker compose exec db psql -U academy -d academy -c 'SELECT id, received_at FROM received_events;'
docker compose down
```

Expected Alice balance after one transfer: 9500 cents. The relay claims
unpublished events with SKIP LOCKED and sends their stable IDs to the consumer.
The consumer records each ID once. A failure after consumer acceptance but before
relay commit may redeliver; the unique event ID prevents a repeated side effect.
The demo intentionally uses one shared PostgreSQL instance for simplicity.

## Test and explore

```sh
go mod verify
go test -race ./...
go vet ./...
go build ./...
# Use a separate disposable PostgreSQL DB, not your application data.
TEST_DATABASE_URL='postgres://user:password@localhost:5432/disposable?sslmode=disable' go test -race -v ./internal/postgres
```

The integration test applies the schema, registers unique users, checks
authorization and idempotency, runs concurrent transfers, verifies balances,
tests failure and retry of delivery, and checks consumer deduplication.

## Ten milestones

1. **Domain:** integer cents; positive amounts, overflow checks, nonnegative balances.
2. **Errors/testing:** sentinel errors; test replay, concurrency and conservation.
3. **Concurrency:** synchronize the memory store; try cancellation and bounded workers.
4. **HTTP:** use context, JSON limits, middleware, health and readiness.
5. **Database:** stable-order row locks, parameterized SQL and atomic transfer/outbox.
6. **Identity:** salted PBKDF2-SHA256 password hashes, HS256 tokens with fixed issuer,
   audience and 15-minute expiry, ownership checks. Try expired and tampered tokens.
7. **Architecture:** Ledger interface, adapters and configuration. Add tracing or a
   bounded cache for non-authoritative data.
8. **Testing:** table-driven tests, race detection and a disposable real database.
9. **Deployment:** multi-stage image, local Compose, CI and graceful shutdown.
10. **Events:** relay committed events and persistent idempotent consumers. Test
    a stopped consumer followed by restart.

## Deliberate limitations

This is not a production identity or banking platform. No real funds, refresh
token lifecycle, MFA, account recovery, key rotation, per-user distributed rate
limits, audit-grade ledger or regulated financial controls are implemented.
Identity tokens are an instructive local HS256 implementation, not a claim of
production security. Use a maintained identity provider, TLS, secret management,
migration tooling, durable monitoring, independent review, and rate limiting for
real applications. The outbox uses HTTP and holds a transaction during bounded
delivery; production deployments should use leases, backoff/jitter, dead-letter
handling, and an independent broker or durable queue where appropriate.
