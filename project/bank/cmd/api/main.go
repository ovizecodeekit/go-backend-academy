package main
import("context";"errors";"log/slog";"net/http";"os";"os/signal";"syscall";"time";"example.com/academy/bank/internal/bank";"example.com/academy/bank/internal/httpapi")
func main(){
 token:=os.Getenv("DEMO_TOKEN");if token==""{slog.Error("DEMO_TOKEN required");os.Exit(1)}
 store:=bank.NewStore(bank.Account{ID:"a",Owner:"demo",Balance:10000},bank.Account{ID:"b",Owner:"demo",Balance:0})
 srv:=&http.Server{Addr:":8080",Handler:httpapi.API{Store:store,DemoToken:token}.Handler(),ReadHeaderTimeout:5*time.Second,ReadTimeout:10*time.Second,WriteTimeout:10*time.Second,IdleTimeout:30*time.Second}
 ctx,stop:=signal.NotifyContext(context.Background(),os.Interrupt,syscall.SIGTERM);defer stop()
 errs:=make(chan error,1);go func(){errs<-srv.ListenAndServe()}()
 select{case err:=<-errs:if !errors.Is(err,http.ErrServerClosed){slog.Error("serve","error",err);os.Exit(1)};case <-ctx.Done():
 shutdown,cancel:=context.WithTimeout(context.Background(),10*time.Second);defer cancel()
 if err:=srv.Shutdown(shutdown);err!=nil{slog.Error("shutdown","error",err);_ = srv.Close()}
 }
}
