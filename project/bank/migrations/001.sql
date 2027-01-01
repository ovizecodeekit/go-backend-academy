CREATE TABLE IF NOT EXISTS accounts(
 id text PRIMARY KEY, owner_id text NOT NULL,
 balance_cents bigint NOT NULL CHECK(balance_cents >= 0)
);
CREATE TABLE IF NOT EXISTS transfers(
 owner_id text NOT NULL, idem_key text NOT NULL,
 from_account text NOT NULL REFERENCES accounts(id),
 to_account text NOT NULL REFERENCES accounts(id),
 amount_cents bigint NOT NULL CHECK(amount_cents > 0),
 CONSTRAINT different_accounts CHECK(from_account <> to_account),
 PRIMARY KEY(owner_id,idem_key)
);
CREATE TABLE IF NOT EXISTS outbox(
 id text PRIMARY KEY, event_type text NOT NULL,
 payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 published_at timestamptz
);
CREATE INDEX IF NOT EXISTS outbox_unpublished ON outbox(created_at) WHERE published_at IS NULL;
CREATE TABLE IF NOT EXISTS users(
 id text PRIMARY KEY, password_salt bytea NOT NULL, password_hash bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS received_events(
 id text PRIMARY KEY, payload jsonb NOT NULL, received_at timestamptz NOT NULL DEFAULT now()
);
