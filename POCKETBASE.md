# PocketBase trên Fly.io

Repository này chứa PocketBase và cấu hình deploy cho Fly.io.

## Chuẩn bị

Thêm `FLY_API_TOKEN` vào GitHub:

1. Mở **Repository > Settings > Secrets and variables > Actions**.
2. Tạo secret `FLY_API_TOKEN` bằng token Fly.io.

Volume dữ liệu PocketBase đã được cấu hình tại `/pb/pb_data`.

## Deploy

Push lên nhánh `main` để GitHub Actions tự deploy, hoặc chạy:

```bash
flyctl deploy --remote-only
```

## Tạo volume lần đầu

Nếu volume chưa tồn tại:

```bash
flyctl volumes create pb_data --region sin --size 1
```

## Tạo tài khoản admin

Sau khi deploy thành công, mở:

```text
https://hup.fly.dev/_/
```

Tạo tài khoản admin tại trang PocketBase Admin UI.

## Kết nối frontend

Cập nhật `config.js` hoặc `vercel.json` để trỏ API tới:

```text
https://hup.fly.dev/api
```
