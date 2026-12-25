/// <reference path="../pb_data/types.d.ts" />

// Chặn client ghi trực tiếp vào dữ liệu tiền. Admin (token quản trị) và các route trong pb_hooks
// (ghi bằng dao, không đi qua *Request hook) không bị ảnh hưởng.

// Các bảng chỉ server hoặc admin được tạo/sửa.
onRecordBeforeCreateRequest((e) => {
  if ($apis.requestInfo(e.httpContext).admin) return;
  throw new ForbiddenError("Thao tác này chỉ thực hiện qua máy chủ.");
}, "purchases", "transactions", "checkins", "withdrawals");

onRecordBeforeUpdateRequest((e) => {
  if ($apis.requestInfo(e.httpContext).admin) return;
  throw new ForbiddenError("Thao tác này chỉ thực hiện qua máy chủ.");
}, "purchases", "transactions", "checkins", "withdrawals");

// Hồ sơ: người dùng chỉ tạo được hồ sơ của chính mình với số dư 0, mã mời do server đặt; chỉ sửa được tên hiển thị.
onRecordBeforeCreateRequest((e) => {
  const info = $apis.requestInfo(e.httpContext);
  if (info.admin) return;
  if (!info.authRecord) throw new ForbiddenError("Bạn cần đăng nhập.");
  const uid = info.authRecord.getId();

  const existing = $app.dao().findRecordsByFilter("profiles", "user = {:u}", "", 1, 0, { u: uid });
  if (existing.length > 0) throw new ForbiddenError("Hồ sơ đã tồn tại.");

  const code = uid.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
  let ref = String(e.record.get("referredBy") || "").trim().toUpperCase();
  if (ref === code) ref = "";

  e.record.set("user", uid);
  e.record.set("balance", 0);
  e.record.set("totalInvested", 0);
  e.record.set("totalWithdrawn", 0);
  e.record.set("inviteCode", code);
  e.record.set("referredBy", ref);
}, "profiles");

onRecordBeforeUpdateRequest((e) => {
  const info = $apis.requestInfo(e.httpContext);
  if (info.admin) return;
  for (const key of Object.keys(info.data || {})) {
    if (key !== "displayName") throw new ForbiddenError("Không được sửa trường này.");
  }
}, "profiles");

// Lệnh nạp: người dùng chỉ tạo lệnh `pending` cho chính mình, và chỉ được chuyển lệnh pending của mình sang `expired`.
// Việc cộng tiền (status credited/approved) chỉ admin làm.
onRecordBeforeCreateRequest((e) => {
  const info = $apis.requestInfo(e.httpContext);
  if (info.admin) return;
  if (!info.authRecord) throw new ForbiddenError("Bạn cần đăng nhập.");
  const amount = Number(e.record.get("amount"));
  if (!Number.isFinite(amount) || amount < 100000) throw new BadRequestError("Số tiền nạp tối thiểu là 100.000 ₫.");
  e.record.set("user", info.authRecord.getId());
  e.record.set("status", "pending");
  e.record.set("creditedAt", "");
  e.record.set("rejectionReason", "");
}, "deposits");

onRecordBeforeUpdateRequest((e) => {
  const info = $apis.requestInfo(e.httpContext);
  if (info.admin) return;
  const keys = Object.keys(info.data || {});
  const expireOnly = keys.length === 1 && keys[0] === "status" && info.data.status === "expired";
  if (!expireOnly || e.record.originalCopy().get("status") !== "pending") {
    throw new ForbiddenError("Chỉ được hủy lệnh nạp đang chờ.");
  }
}, "deposits");
