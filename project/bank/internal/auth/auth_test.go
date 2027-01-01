package auth

import (
	"strings"
	"testing"
	"time"
)

func TestSignedToken(t *testing.T) {
	s := Service{Secret: []byte(strings.Repeat("s", 32))}
	now := time.Unix(1700000000, 0)
	token, err := s.Issue("alice", now)
	if err != nil {
		t.Fatal(err)
	}
	if user, err := s.Verify(token, now); err != nil || user != "alice" {
		t.Fatalf("%q %v", user, err)
	}
	for _, bad := range []string{token + "x", "none." + strings.Split(token, ".")[1] + ".", strings.Replace(token, ".", "..", 1)} {
		if _, err = s.Verify(bad, now); err == nil {
			t.Fatal("accepted malformed token")
		}
	}
	if _, err = s.Verify(token, now.Add(15*time.Minute)); err == nil {
		t.Fatal("accepted expired token")
	}
	if _, err = s.Verify(token, now.Add(-time.Second)); err == nil {
		t.Fatal("accepted future token")
	}
}
