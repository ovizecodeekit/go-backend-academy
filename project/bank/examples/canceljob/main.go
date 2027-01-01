// Run from project/bank: go run ./examples/canceljob
// Try success with: go run ./examples/canceljob -timeout=5s
package main

import (
	"context"
	"flag"
	"fmt"
	"time"
)

func processTransaction(ctx context.Context, id string) error {
	fmt.Println("Processing:", id)
	timer := time.NewTimer(4 * time.Second)
	defer timer.Stop()

	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-timer.C:
		fmt.Println("Transaction completed:", id)
		return nil
	}
}

func main() {
	timeout := flag.Duration("timeout", 2*time.Second, "context deadline")
	flag.Parse()

	ctx, cancel := context.WithTimeout(context.Background(), *timeout)
	defer cancel()

	if err := processTransaction(ctx, "TXN-101"); err != nil {
		fmt.Println("Error:", err)
	}
}
