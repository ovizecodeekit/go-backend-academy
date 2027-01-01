FROM golang:1.26.12 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY cmd ./cmd
COPY internal ./internal
RUN CGO_ENABLED=0 go build -buildvcs=false -o /bank ./cmd/api && CGO_ENABLED=0 go build -buildvcs=false -o /events ./cmd/events
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /bank /bank
COPY --from=build /events /events
EXPOSE 8080 8081
ENTRYPOINT ["/bank"]
