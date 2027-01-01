-- Educational PostgreSQL design. The runnable demo uses an in-memory repository.
CREATE TABLE accounts(
 id text PRIMARY KEY, owner_id text NOT NULL,
 balance_cents bigint NOT NULL CHECK(balance_cents >= 0)
);
CREATE TABLE transfers(
 owner_id text NOT NULL, idem_key text NOT NULL,
 from_account text NOT NULL REFERENCES accounts(id),
 to_account text NOT NULL REFERENCES accounts(id),
 amount_cents bigint NOT NULL CHECK(amount_cents > 0),
 CONSTRAINT different_accounts CHECK(from_account <> to_account),
 PRIMARY KEY(owner_id,idem_key)
);
CREATE TABLE outbox(
 id text PRIMARY KEY, event_type text NOT NULL,
 payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 published_at timestamptz
);
