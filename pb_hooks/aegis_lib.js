// Hàm dùng chung cho các route tiền trong pb_hooks (nạp bằng require(`${__hooks}/aegis_lib.js`)).
// Mọi hàm nhận `dao` (hoặc txDao trong giao dịch) để đọc và ghi cùng một giao dịch.

const DEPOSIT_MIN = 100000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

// Ngày theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD; offsetDays = -1 là hôm qua.
function vnDate(offsetDays) {
  return new Date(Date.now() + VN_OFFSET_MS + (offsetDays || 0) * 86400000).toISOString().slice(0, 10);
}

// Giờ rút tiền: 08:00 đến trước 20:00 theo giờ Việt Nam.
const WITHDRAW_OPEN_HOUR = 8;
const WITHDRAW_CLOSE_HOUR = 20;
function withdrawWindowOpen(nowMs) {
  const hour = new Date((nowMs === undefined ? Date.now() : nowMs) + VN_OFFSET_MS).getUTCHours();
  return hour >= WITHDRAW_OPEN_HOUR && hour < WITHDRAW_CLOSE_HOUR;
}

function profileOf(dao, uid) {
  const rows = dao.findRecordsByFilter("profiles", "user = {:u}", "", 1, 0, { u: uid });
  return rows.length > 0 ? rows[0] : null;
}

// Đã có lệnh nạp thành công >= 100.000đ. Chỉ admin tạo được giao dịch `deposit` và đổi trạng thái lệnh nạp,
// nên hai nguồn dữ liệu này đáng tin.
function hasQualifyingDeposit(dao, uid) {
  const credited = dao.findRecordsByFilter(
    "deposits",
    "user = {:u} && amount >= 100000 && (status = 'credited' || status = 'approved')",
    "", 1, 0, { u: uid }
  );
  if (credited.length > 0) return true;
  const txns = dao.findRecordsByFilter("transactions", "user = {:u} && kind = 'deposit'", "", 500, 0, { u: uid });
  let sum = 0;
  for (const t of txns) sum += Number(t.get("amount")) || 0;
  return sum >= DEPOSIT_MIN;
}

function hasPurchase(dao, uid) {
  return dao.findRecordsByFilter("purchases", "user = {:u}", "", 1, 0, { u: uid }).length > 0;
}

// Số ngày điểm danh liên tiếp tính đến hôm nay (0 nếu hôm nay chưa điểm danh), giống cách tính ở giao diện.
function checkinStreak(dao, uid) {
  const rows = dao.findRecordsByFilter("checkins", "user = {:u}", "-date", 120, 0, { u: uid });
  const days = {};
  for (const r of rows) days[String(r.get("date"))] = true;
  let n = 0;
  while (days[vnDate(-n)]) n += 1;
  return n;
}

// Số F1 hợp lệ: thành viên có profiles.referredBy = mã của người này và đã mua ít nhất một gói.
function qualifiedF1Count(dao, inviteCode, stopAt) {
  if (!inviteCode) return 0;
  const members = dao.findRecordsByFilter("profiles", "referredBy = {:c}", "", 300, 0, { c: inviteCode });
  let n = 0;
  for (const m of members) {
    if (hasPurchase(dao, m.get("user"))) {
      n += 1;
      if (stopAt && n >= stopAt) break;
    }
  }
  return n;
}

function addTransaction(dao, uid, kind, amount, note) {
  const rec = new Record(dao.findCollectionByNameOrId("transactions"));
  rec.set("user", uid);
  rec.set("kind", kind);
  rec.set("amount", amount);
  rec.set("note", note);
  dao.saveRecord(rec);
}

// Cộng (delta > 0) hoặc trừ (delta < 0) số dư và ghi giao dịch tương ứng.
function applyBalance(dao, profile, kind, delta, note) {
  const next = (Number(profile.get("balance")) || 0) + delta;
  profile.set("balance", next);
  dao.saveRecord(profile);
  addTransaction(dao, profile.get("user"), kind, delta, note);
  return next;
}

module.exports = {
  DEPOSIT_MIN,
  vnDate,
  withdrawWindowOpen,
  profileOf,
  hasQualifyingDeposit,
  hasPurchase,
  checkinStreak,
  qualifiedF1Count,
  addTransaction,
  applyBalance,
};
