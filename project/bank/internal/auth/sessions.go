package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"time"
)

type Session struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
}

func randomToken() (string, []byte, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", nil, err
	}
	raw := base64.RawURLEncoding.EncodeToString(b)
	sum := sha256.Sum256([]byte(raw))
	return raw, sum[:], nil
}
func tokenHash(raw string) ([]byte, error) {
	decoded, err := base64.RawURLEncoding.DecodeString(raw)
	if err != nil || len(decoded) != 32 || base64.RawURLEncoding.EncodeToString(decoded) != raw {
		return nil, ErrCredentials
	}
	sum := sha256.Sum256([]byte(raw))
	return sum[:], nil
}

// StartSession is called only after credential verification. Raw refresh tokens
// are returned once and never stored; a family expires after seven days.
func (s Service) StartSession(ctx context.Context, user, access string) (Session, error) {
	var empty Session
	family, _, err := randomToken()
	if err != nil {
		return empty, err
	}
	raw, digest, err := randomToken()
	if err != nil {
		return empty, err
	}
	tx, err := s.DB.BeginTx(ctx, nil)
	if err != nil {
		return empty, err
	}
	defer tx.Rollback()
	if _, err = tx.ExecContext(ctx, "INSERT INTO refresh_families(id,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')", family, user); err != nil {
		return empty, err
	}
	if _, err = tx.ExecContext(ctx, "INSERT INTO refresh_tokens(token_hash,family_id) VALUES($1,$2)", digest, family); err != nil {
		return empty, err
	}
	if err = tx.Commit(); err != nil {
		return empty, err
	}
	return Session{access, raw, "Bearer", 900}, nil
}

// Rotate serializes a family before inspecting token usage. Reusing a consumed
// token revokes the entire family; even simultaneous requests cannot both rotate.
func (s Service) Rotate(ctx context.Context, raw string) (Session, error) {
	var empty Session
	digest, err := tokenHash(raw)
	if err != nil {
		return empty, err
	}
	tx, err := s.DB.BeginTx(ctx, nil)
	if err != nil {
		return empty, err
	}
	defer tx.Rollback()
	var family string
	err = tx.QueryRowContext(ctx, "SELECT family_id FROM refresh_tokens WHERE token_hash=$1", digest).Scan(&family)
	if errors.Is(err, sql.ErrNoRows) {
		return empty, ErrCredentials
	}
	if err != nil {
		return empty, err
	}
	var user string
	var active bool
	err = tx.QueryRowContext(ctx, "SELECT user_id,revoked_at IS NULL AND expires_at>now() FROM refresh_families WHERE id=$1 FOR UPDATE", family).Scan(&user, &active)
	if errors.Is(err, sql.ErrNoRows) {
		return empty, ErrCredentials
	}
	if err != nil {
		return empty, err
	}
	if !active {
		return empty, ErrCredentials
	}
	var used sql.NullTime
	if err = tx.QueryRowContext(ctx, "SELECT used_at FROM refresh_tokens WHERE token_hash=$1", digest).Scan(&used); err != nil {
		return empty, err
	}
	if used.Valid {
		if _, err = tx.ExecContext(ctx, "UPDATE refresh_families SET revoked_at=now() WHERE id=$1", family); err != nil {
			return empty, err
		}
		if err = tx.Commit(); err != nil {
			return empty, err
		}
		return empty, ErrCredentials
	}
	next, nextHash, err := randomToken()
	if err != nil {
		return empty, err
	}
	access, err := s.Issue(user, time.Now())
	if err != nil {
		return empty, err
	}
	if _, err = tx.ExecContext(ctx, "UPDATE refresh_tokens SET used_at=now() WHERE token_hash=$1", digest); err != nil {
		return empty, err
	}
	if _, err = tx.ExecContext(ctx, "INSERT INTO refresh_tokens(token_hash,family_id) VALUES($1,$2)", nextHash, family); err != nil {
		return empty, err
	}
	if err = tx.Commit(); err != nil {
		return empty, err
	}
	return Session{access, next, "Bearer", 900}, nil
}
func (s Service) Logout(ctx context.Context, raw string) error {
	digest, err := tokenHash(raw)
	if err != nil {
		return nil
	}
	_, err = s.DB.ExecContext(ctx, "UPDATE refresh_families SET revoked_at=COALESCE(revoked_at,now()) WHERE id=(SELECT family_id FROM refresh_tokens WHERE token_hash=$1)", digest)
	return err
}
