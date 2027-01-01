// Package auth is a small, local educational identity service. For production
// use an audited identity provider, key rotation, rate limits and TLS.
package auth

import (
	"context"
	"crypto/hmac"
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"regexp"
	"strings"
	"time"
)

var ErrCredentials = errors.New("invalid credentials")
var ErrRegistration = errors.New("registration failed")
var userPattern = regexp.MustCompile("^[a-zA-Z0-9_-]{3,40}$")

const issuer = "go-backend-academy-demo"

type Service struct {
	DB     *sql.DB
	Secret []byte
}
type claims struct {
	Subject  string `json:"sub"`
	Issuer   string `json:"iss"`
	Audience string `json:"aud"`
	Expires  int64  `json:"exp"`
	Issued   int64  `json:"iat"`
}

func hash(password string, salt []byte) ([]byte, error) {
	return pbkdf2.Key(sha256.New, password, salt, 600000, 32)
}
func (s Service) Register(ctx context.Context, user, password string) error {
	if !userPattern.MatchString(user) || len(password) < 12 || len(password) > 128 {
		return ErrRegistration
	}
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return err
	}
	digest, err := hash(password, salt)
	if err != nil {
		return err
	}
	tx, err := s.DB.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	res, err := tx.ExecContext(ctx, "INSERT INTO users(id,password_salt,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING", user, salt, digest)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n != 1 {
		return ErrRegistration
	}
	// Each learner gets a funded fictional practice account.
	if _, err = tx.ExecContext(ctx, "INSERT INTO accounts(id,owner_id,balance_cents) VALUES($1,$2,10000)", "user-"+user, user); err != nil {
		return err
	}
	return tx.Commit()
}
func (s Service) Login(ctx context.Context, user, password string) (string, error) {
	if !userPattern.MatchString(user) || len(password) > 128 {
		return "", ErrCredentials
	}
	salt, digest := make([]byte, 16), make([]byte, 32)
	err := s.DB.QueryRowContext(ctx, "SELECT password_salt,password_hash FROM users WHERE id=$1", user).Scan(&salt, &digest)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return "", err
	}
	candidate, hashErr := hash(password, salt)
	if hashErr != nil {
		return "", hashErr
	}
	if err != nil || subtle.ConstantTimeCompare(candidate, digest) != 1 {
		return "", ErrCredentials
	}
	return s.Issue(user, time.Now())
}

var enc = base64.RawURLEncoding
var header = enc.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))

func (s Service) Issue(user string, now time.Time) (string, error) {
	if len(s.Secret) < 32 || !userPattern.MatchString(user) {
		return "", ErrCredentials
	}
	payload, err := json.Marshal(claims{user, issuer, "academy-api", now.Add(15 * time.Minute).Unix(), now.Unix()})
	if err != nil {
		return "", err
	}
	data := header + "." + enc.EncodeToString(payload)
	return data + "." + enc.EncodeToString(s.sign(data)), nil
}
func (s Service) sign(data string) []byte {
	mac := hmac.New(sha256.New, s.Secret)
	mac.Write([]byte(data))
	return mac.Sum(nil)
}
func (s Service) Verify(token string, now time.Time) (string, error) {
	if len(s.Secret) < 32 || len(token) > 4096 {
		return "", ErrCredentials
	}
	parts := strings.Split(token, ".")
	if len(parts) != 3 || parts[0] != header {
		return "", ErrCredentials
	}
	sig, err := enc.DecodeString(parts[2])
	if err != nil || !hmac.Equal(sig, s.sign(parts[0]+"."+parts[1])) {
		return "", ErrCredentials
	}
	payload, err := enc.DecodeString(parts[1])
	if err != nil {
		return "", ErrCredentials
	}
	var c claims
	if json.Unmarshal(payload, &c) != nil || c.Issuer != issuer || c.Audience != "academy-api" || !userPattern.MatchString(c.Subject) || c.Expires <= now.Unix() || c.Issued > now.Unix() || c.Expires-c.Issued != 900 {
		return "", ErrCredentials
	}
	return c.Subject, nil
}
