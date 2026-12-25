/// <reference path="../pb_data/types.d.ts" />

// Các thao tác làm đổi số dư (quà chào mừng, điểm danh, nhiệm vụ, rút tiền) chạy trên server.
// Client không còn quyền sửa `profiles.balance` hay tạo giao dịch; xem guards.pb.js.
//
// Hằng số khớp với assets/index-app.js: `de` (quà chào mừng), `Si` (điểm danh), `me` (nhiệm vụ).
// Khi đổi ở frontend phải đổi cả ở đây.

routerAdd("POST", "/api/aegis/welcome-gift", (c) => {
  const lib = require(`${__hooks}/aegis_lib.js`);
  const GIFT = 20000;
  const uid = $apis.requestInfo(c).authRecord.getId();
  let outcome = "ok";

  $app.dao().runInTransaction((txDao) => {
    const profile = lib.profileOf(txDao, uid);
    if (!profile) { outcome = "no_profile"; return; }
    const claimed = txDao.findRecordsByFilter("transactions", "user = {:u} && kind = 'bonus'", "", 1, 0, { u: uid });
    if (claimed.length > 0) { outcome = "claimed"; return; }
    lib.applyBalance(txDao, profile, "bonus", GIFT, "Quà chào mừng 7 năm thành lập AEGIS DEFENSE");
  });

  if (outcome === "no_profile") throw new BadRequestError("Chưa có hồ sơ tài khoản, vui lòng đăng nhập lại.");
  if (outcome === "claimed") throw new BadRequestError("Bạn đã nhận quà chào mừng trước đó rồi.");
  return c.json(200, { ok: true, amount: GIFT });
}, $apis.requireRecordAuth("users"));

routerAdd("POST", "/api/aegis/checkin", (c) => {
  const lib = require(`${__hooks}/aegis_lib.js`);
  const REWARD = 5000;
  const uid = $apis.requestInfo(c).authRecord.getId();
  const today = lib.vnDate(0);
  let outcome = "ok";

  $app.dao().runInTransaction((txDao) => {
    const profile = lib.profileOf(txDao, uid);
    if (!profile) { outcome = "no_profile"; return; }
    const done = txDao.findRecordsByFilter("checkins", "user = {:u} && date = {:d}", "", 1, 0, { u: uid, d: today });
    if (done.length > 0) { outcome = "done"; return; }

    const checkin = new Record(txDao.findCollectionByNameOrId("checkins"));
    checkin.set("user", uid);
    checkin.set("date", today);
    checkin.set("amount", REWARD);
    txDao.saveRecord(checkin);
    lib.applyBalance(txDao, profile, "checkin", REWARD, "Thưởng điểm danh hằng ngày");
  });

  if (outcome === "no_profile") throw new BadRequestError("Chưa có hồ sơ tài khoản, vui lòng đăng nhập lại.");
  if (outcome === "done") throw new BadRequestError("Hôm nay bạn đã điểm danh rồi.");
  return c.json(200, { ok: true, date: today, amount: REWARD });
}, $apis.requireRecordAuth("users"));

routerAdd("POST", "/api/aegis/mission", (c) => {
  const lib = require(`${__hooks}/aegis_lib.js`);
  const MISSIONS = {
    "first-invest": { reward: 30000, target: 1, kind: "purchases" },
    "checkin-7": { reward: 20000, target: 7, kind: "streak" },
    "checkin-30": { reward: 150000, target: 30, kind: "streak" },
    "f1-3": { reward: 50000, target: 3, kind: "f1" },
    "f1-10": { reward: 200000, target: 10, kind: "f1" },
    "f1-30": { reward: 500000, target: 30, kind: "f1" },
  };
  const info = $apis.requestInfo(c);
  const uid = info.authRecord.getId();
  const missionId = String((info.data || {}).missionId || "");
  const mission = Object.prototype.hasOwnProperty.call(MISSIONS, missionId) ? MISSIONS[missionId] : null;
  if (!mission) throw new BadRequestError("Nhiệm vụ không hợp lệ.");

  let outcome = "ok";
  $app.dao().runInTransaction((txDao) => {
    const profile = lib.profileOf(txDao, uid);
    if (!profile) { outcome = "no_profile"; return; }

    const note = "Nhiệm vụ: " + missionId;
    const received = txDao.findRecordsByFilter(
      "transactions", "user = {:u} && kind = 'mission' && note = {:n}", "", 1, 0, { u: uid, n: note }
    );
    if (received.length > 0) { outcome = "received"; return; }

    let progress = 0;
    if (mission.kind === "purchases") {
      progress = lib.hasPurchase(txDao, uid) ? 1 : 0;
    } else if (mission.kind === "streak") {
      progress = lib.checkinStreak(txDao, uid);
    } else if (mission.kind === "f1") {
      // Giống giao diện: F1 chỉ được tính khi chính người này đã nạp thành công tối thiểu 100.000đ.
      if (lib.hasQualifyingDeposit(txDao, uid)) {
        progress = lib.qualifiedF1Count(txDao, String(profile.get("inviteCode") || ""), mission.target);
      }
    }
    if (progress < mission.target) { outcome = "not_ready"; return; }

    lib.applyBalance(txDao, profile, "mission", mission.reward, note);
  });

  if (outcome === "no_profile") throw new BadRequestError("Chưa có hồ sơ tài khoản, vui lòng đăng nhập lại.");
  if (outcome === "received") throw new BadRequestError("Bạn đã nhận thưởng nhiệm vụ này rồi.");
  if (outcome === "not_ready") throw new BadRequestError("Bạn chưa hoàn thành nhiệm vụ này.");
  return c.json(200, { ok: true, missionId: missionId, amount: mission.reward });
}, $apis.requireRecordAuth("users"));

routerAdd("POST", "/api/aegis/withdraw", (c) => {
  const lib = require(`${__hooks}/aegis_lib.js`);
  const MIN_WITHDRAW = 50000;
  const FEE_RATE = 0.03;
  const info = $apis.requestInfo(c);
  const uid = info.authRecord.getId();
  const data = info.data || {};

  const amount = Number(data.amount);
  const bankName = String(data.bankName || "").trim();
  const accountNumber = String(data.accountNumber || "").trim();
  const accountHolder = String(data.accountHolder || "").trim();

  if (!lib.withdrawWindowOpen()) throw new BadRequestError("Thời gian rút tiền từ 8h đến 20h hằng ngày (giờ Việt Nam).");
  if (!Number.isInteger(amount) || amount < MIN_WITHDRAW) throw new BadRequestError("Số tiền rút tối thiểu là 50.000 ₫.");
  if (!bankName || !accountHolder || !/^[0-9]{4,30}$/.test(accountNumber)) {
    throw new BadRequestError("Vui lòng nhập đầy đủ thông tin ngân hàng.");
  }
  if (bankName.length > 200 || accountHolder.length > 200) throw new BadRequestError("Thông tin ngân hàng quá dài.");

  const fee = Math.round(amount * FEE_RATE);
  const net = amount - fee;
  let outcome = "ok";

  $app.dao().runInTransaction((txDao) => {
    const profile = lib.profileOf(txDao, uid);
    if (!profile) { outcome = "no_profile"; return; }
    if ((Number(profile.get("balance")) || 0) < amount) { outcome = "insufficient"; return; }
    if (!lib.hasPurchase(txDao, uid)) { outcome = "no_purchase"; return; }
    if (!lib.hasQualifyingDeposit(txDao, uid)) { outcome = "no_deposit"; return; }

    const withdrawal = new Record(txDao.findCollectionByNameOrId("withdrawals"));
    withdrawal.set("user", uid);
    withdrawal.set("amount", net);
    withdrawal.set("bankName", bankName);
    withdrawal.set("accountNumber", accountNumber);
    withdrawal.set("accountHolder", accountHolder);
    withdrawal.set("status", "pending");
    txDao.saveRecord(withdrawal);

    profile.set("totalWithdrawn", (Number(profile.get("totalWithdrawn")) || 0) + net);
    lib.applyBalance(txDao, profile, "withdraw", -amount, "Yêu cầu rút về " + bankName + " · phí 3%: " + fee + "₫");
  });

  if (outcome === "no_profile") throw new BadRequestError("Chưa có hồ sơ tài khoản, vui lòng đăng nhập lại.");
  if (outcome === "insufficient") throw new BadRequestError("Số dư không đủ.");
  if (outcome === "no_purchase") throw new BadRequestError("Bạn cần mua 1 gói để kích hoạt rút tiền.");
  if (outcome === "no_deposit") throw new BadRequestError("Bạn cần nạp tối thiểu 100.000 ₫ trước khi rút tiền.");
  return c.json(200, { ok: true, amount: amount, fee: fee, net: net });
}, $apis.requireRecordAuth("users"));
