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

## Tiền chỉ đổi qua server (pb_hooks)

- `pb_hooks/purchase.pb.js`: `POST /api/aegis/purchase` mở gói, trừ số dư, trả hoa hồng F1 15.000đ (một lần cho mỗi F1, khi mở gói đầu tiên). Người mời lấy từ `profiles.referredBy`.
- `pb_hooks/money.pb.js`: `POST /api/aegis/welcome-gift`, `/checkin`, `/mission`, `/withdraw`.
- `pb_hooks/guards.pb.js`: người dùng thường không tạo hay sửa được `purchases`, `transactions`, `checkins`, `withdrawals`; chỉ sửa được `displayName` trong `profiles` (hồ sơ mới luôn có số dư 0, mã mời do server đặt); lệnh nạp luôn là `pending` và chỉ được chuyển sang `expired`. Admin vẫn làm được mọi thứ, các route trên ghi bằng dao nên không bị chặn.
- `pb_hooks/aegis_lib.js`: hàm dùng chung.

Các bảng giá trị trong hook phải khớp frontend (`assets/index-app.js`): bảng gói `PLANS`, quà chào mừng 20.000, điểm danh 5.000, bảng nhiệm vụ `MISSIONS`. Đổi ở một nơi thì đổi cả hai.
Sau khi deploy, import lại `pb_collections.json` (merge) để các quy tắc `createRule`/`updateRule = null` có hiệu lực; hook vẫn chặn kể cả khi chưa import.

## Rút tiền, lý do từ chối, migration

- Rút tiền chỉ trong khung 8h–20h giờ Việt Nam (`withdrawWindowOpen` trong `pb_hooks/aegis_lib.js`) và chỉ khi đã mua ít nhất 1 gói, ngoài điều kiện đã nạp tối thiểu 100.000đ.
- `pb_migrations/1766620000_withdrawals_rejection_reason.js` thêm trường `withdrawals.rejectionReason` khi PocketBase khởi động (Dockerfile đã copy thư mục và truyền `--migrationsDir`). Trường này cũng có trong `pb_collections.json` với cùng id `wdr00007`, nên import lại không tạo trùng.
- Trang Quản trị: từ chối rút tiền bắt buộc nhập lý do (lưu vào `rejectionReason`, thành viên xem được ở lịch sử rút); tab Nạp tiền có chọn nhiều lệnh để xóa và nút xóa toàn bộ lịch sử đã xử lý (lệnh `pending` được giữ lại).
