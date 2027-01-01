// Package httpapi exposes the demo ledger using net/http.
package httpapi
import(
 "crypto/subtle"
 "encoding/json"
 "errors"
 "io"
 "net/http"
 "example.com/academy/bank/internal/bank"
)
type API struct{ Store *bank.Store; DemoToken string }
// Handler uses a single configured demo token, not a production identity provider.
func(a API)Handler()http.Handler{
 mux:=http.NewServeMux()
 mux.HandleFunc("GET /health",func(w http.ResponseWriter,r *http.Request){write(w,200,map[string]string{"status":"ok"})})
 mux.HandleFunc("GET /accounts/{id}",a.authorize(func(w http.ResponseWriter,r *http.Request){
  account,err:=a.Store.Get(r.Context(),"demo",r.PathValue("id"));if err!=nil{fail(w,err);return};write(w,200,account)
 }))
 mux.HandleFunc("POST /transfers",a.authorize(func(w http.ResponseWriter,r *http.Request){
  r.Body=http.MaxBytesReader(w,r.Body,4096)
  var req struct{From string `json:"from"`;To string `json:"to"`;Amount int64 `json:"amount_cents"`}
  dec:=json.NewDecoder(r.Body);dec.DisallowUnknownFields()
  if err:=dec.Decode(&req);err!=nil||dec.Decode(new(any))!=io.EOF{fail(w,bank.ErrInvalid);return}
  receipt,err:=a.Store.Transfer(r.Context(),"demo",req.From,req.To,r.Header.Get("Idempotency-Key"),req.Amount)
  if err!=nil{fail(w,err);return};write(w,200,receipt)
 }))
 return mux
}
func(a API)authorize(next http.HandlerFunc)http.HandlerFunc{return func(w http.ResponseWriter,r *http.Request){
 token:=r.Header.Get("Authorization")
 if a.DemoToken==""||subtle.ConstantTimeCompare([]byte(token),[]byte("Bearer "+a.DemoToken))!=1{write(w,401,map[string]string{"error":"unauthorized"});return};next(w,r)
}}
func write(w http.ResponseWriter,status int,value any){w.Header().Set("Content-Type","application/json");w.WriteHeader(status);_ = json.NewEncoder(w).Encode(value)}
func fail(w http.ResponseWriter,err error){
 status,message:=500,"internal error"
 switch{case errors.Is(err,bank.ErrInvalid):status,message=400,"invalid request";case errors.Is(err,bank.ErrNotFound):status,message=404,"not found";case errors.Is(err,bank.ErrForbidden):status,message=403,"forbidden";case errors.Is(err,bank.ErrFunds):status,message=409,"insufficient funds";case errors.Is(err,bank.ErrConflict):status,message=409,"idempotency conflict"}
 write(w,status,map[string]string{"error":message})
}
