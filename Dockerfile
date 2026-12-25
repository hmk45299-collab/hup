FROM alpine:3.20

ARG PB_VERSION=0.22.27

RUN apk add --no-cache ca-certificates unzip wget && \
    mkdir -p /pb/pb_data /pb/pb_public /pb/pb_hooks /pb/pb_migrations && \
    wget -q "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip" -O /tmp/pocketbase.zip && \
    unzip -o /tmp/pocketbase.zip -d /pb && \
    chmod +x /pb/pocketbase && \
    rm -f /tmp/pocketbase.zip

COPY pb_hooks /pb/pb_hooks
COPY pb_migrations /pb/pb_migrations

WORKDIR /pb
EXPOSE 8080

CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8080", "--dir=/pb/pb_data", "--publicDir=/pb/pb_public", "--hooksDir=/pb/pb_hooks", "--migrationsDir=/pb/pb_migrations"]
