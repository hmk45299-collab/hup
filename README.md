# hup

> Repository chứa frontend AEGIS và backend PocketBase deploy trên Fly.io.

## Cấu trúc

- `index.html`, `assets/`, `generated/`: frontend static.
- `Dockerfile`, `fly.toml`: backend PocketBase.
- `pb_collections.json`: schema PocketBase cần import.
- `.github/workflows/deploy-fly.yml`: tự deploy backend lên Fly.io.

## Deploy backend

Xem hướng dẫn tại [`POCKETBASE.md`](POCKETBASE.md).

Sau khi deploy PocketBase, mở `https://hup.fly.dev/_/` để tạo tài khoản admin.

## Frontend trên Vercel

API backend cần trỏ tới `https://hup.fly.dev/api` trong `config.js` hoặc `/api` thông qua rewrite trong `vercel.json`.
