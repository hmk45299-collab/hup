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

## Import collections

PocketBase `0.22.27` yêu cầu file export dùng khóa `schema` và các loại field cũ.
Sau khi đăng nhập Admin UI, vào **Settings > Import collections**, tải `pb_collections.json`
từ repository này lên, bật **Merge with the existing collections**, rồi mới xem lại và xác nhận.
Tùy chọn này giữ collection xác thực `users` có sẵn mà các quan hệ hồ sơ cần dùng.
PocketBase tự thêm các field hệ thống `id`, `created` và `updated`.
Việc import bản mới cũng thêm field `rejectionReason` cho collection `deposits`,
dùng để lưu và hiển thị lý do admin từ chối lệnh nạp.
Collection `vip_overrides` lưu cấp VIP admin đặt thủ công (1–5); để trống record
thì VIP tiếp tục tự tính theo điều kiện nạp và đội nhóm. Collection này chỉ cho
phép admin tạo, sửa hoặc xóa để thành viên không thể tự nâng cấp.

## Kết nối frontend

Cập nhật `config.js` hoặc `vercel.json` để trỏ API tới:

```text
https://hup.fly.dev/api
```
