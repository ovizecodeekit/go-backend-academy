FROM golang:1.25 AS build
WORKDIR /src
COPY go.mod ./
COPY cmd ./cmd
COPY internal ./internal
RUN CGO_ENABLED=0 go build -o /bank ./cmd/api
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /bank /bank
EXPOSE 8080
ENTRYPOINT ["/bank"]
