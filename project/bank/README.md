# Bank Account capstone: runnable educational reference

A Go 1.25 standard-library demonstration of integer-cent transfers, synchronization, context, scoped idempotency, HTTP request validation, explicit demo authorization and graceful termination. **Educational only.** State and receipt history are in memory, reset on restart, and a single configured demo token is not production authentication.

## Run
```sh
go test -race ./...
DEMO_TOKEN=local-demo go run ./cmd/api
curl -H 'Authorization: Bearer local-demo' http://localhost:8080/accounts/a
curl -X POST http://localhost:8080/transfers -H 'Authorization: Bearer local-demo' -H 'Idempotency-Key: example-1' -H 'Content-Type: application/json' -d '{"from":"a","to":"b","amount_cents":500}'
```

## Extend the project
1. Domain: validate integer cents, positive amounts and overflow; retain nonnegative balances.
2. Tests: test errors, replay, concurrent withdrawals, balance conservation.
3. Concurrency: the reference locks its shared store. Extend with a bounded cancellable notification queue.
4. HTTP: GET account and POST transfers, JSON limits, demo token and idempotency.
5. Database: apply migrations/001.sql in an isolated PostgreSQL environment. Replace Store with a transaction-backed repository: select both rows in stable order FOR UPDATE, check ownership and balance, reserve idempotency key with UNIQUE constraints, update balances, insert transfer and outbox, then commit. Implement retries for retryable serialization failures.
6. Authentication: replace demo token with actual user identity verification; enforce account ownership. Do not expose the demo publicly.
7. Architecture: inject repository interfaces; add config, structured logs, caching solely for non-authoritative data.
8. Testing: disposable PostgreSQL integration tests should cover rollback, concurrent transfers, duplicate keys and failures.
9. Deployment: Dockerfile builds the in-memory demo. Real deployments require HTTPS, secrets, persistent storage, readiness and monitoring.
10. Events: relay committed outbox rows, publish stable IDs, deduplicate consumers in durable transactions. Implement before claiming durable event delivery.

The PostgreSQL repository, identity provider, distributed messaging, and observability stack are intentionally extension exercises, not claimed as implemented services. Review the detailed corresponding Academy lessons and self-assess whether you can extend this reference safely.
