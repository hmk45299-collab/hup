# AEGIS DEFENSE — Web v4

Giao diện làm lại toàn bộ (sáng, tối giản, phong cách fintech), nối trực tiếp backend PocketBase + hooks tại `https://hup.fly.dev/api`.

Bản v4: thêm ảnh minh hoạ `public/generated/plan-11.jpg … plan-15.jpg` vào đầu mỗi thẻ gói (trang chủ, trang Gói đầu tư và modal chi tiết gói).

## Cấu trúc

- `index.html`, `src/`, `public/` — mã nguồn frontend (React + Vite).
- `dist/` — bản build sẵn để đưa lên Vercel (Upload thư mục này).
- `public/config.js` — địa chỉ API: `https://hup.fly.dev/api`.
- `server-patch/purchase.pb.js` — bản server vá bảng giá gói mới (bắt buộc cập nhật, xem bên dưới).

## Build lại

```bash
npm install
npm run build
```

## Deploy frontend

- Vercel: kéo thả thư mục `dist/` (Add New Project → Upload) hoặc deploy từ repo GitHub.
- API đã trỏ sẵn về `https://hup.fly.dev/api` (xem `public/config.js`).

## Cập nhật bảng giá mới trên server (bắt buộc)

Giá gói được máy chủ kiểm tra trong `pb_hooks/purchase.pb.js` (repo GitHub `hmk45299-collab/hup`).

Bảng giá mới:

| Gói | Vốn | Lãi/ngày | Kỳ hạn |
|---|---|---|---|
| sv-11 Gói Khởi Đầu | 50.000₫ | 17% | 15 ngày |
| sv-12 Gói Tăng Tốc | 200.000₫ | 17,5% | 20 ngày |
| sv-13 Gói Chuyên Nghiệp | 500.000₫ | 18% | 25 ngày |
| sv-14 Gói Chiến Lược | 2.000.000₫ | 18,5% | 30 ngày |
| sv-15 Gói VIP Doanh Nghiệp | 10.000.000₫ | 19% | 45 ngày |

Cách cập nhật: mở file trên GitHub → thay toàn bộ nội dung bằng file `server-patch/purchase.pb.js` → Commit.
Workflow `Deploy PocketBase to Fly.io` sẽ tự deploy lại máy chủ (~1–2 phút).

> Chưa cập nhật file này thì server vẫn trừ giá cũ (100k / 500k / 1M / 5M / 20M).

## Luồng tiền (đã nối đúng server)

- Nạp tiền tự động: tạo lệnh `pending` (tối thiểu 100.000₫) → QR MSB → webhook ngân hàng cộng tiền, web tự dò mỗi 4 giây và tự cập nhật số dư (nhận cả `credited` và `approved`).
- Mua gói: `POST /api/aegis/purchase` (server trừ số dư + trả hoa hồng F1 15.000₫ cho lần mua đầu của F1).
- Điểm danh: `POST /api/aegis/checkin` (+5.000₫/ngày, giờ VN).
- Nhiệm vụ: `POST /api/aegis/mission`.
- Rút tiền: `POST /api/aegis/withdraw` (08:00–20:00 giờ VN, tối thiểu 50.000₫, phí 3%, cần đã mua gói và đã nạp ≥ 100.000₫).
- Quà chào mừng: `POST /api/aegis/welcome-gift` (+20.000₫, một lần).
