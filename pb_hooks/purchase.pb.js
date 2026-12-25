/// <reference path="../pb_data/types.d.ts" />

// Mua gói đầu tư chạy hoàn toàn trên server: kiểm tra giá gói, trừ số dư, tạo gói và trả hoa hồng F1
// trong một giao dịch. Client không còn quyền tự tạo bản ghi `purchases`.
//
// Bảng gói lấy từ biến `ce` trong assets/index-app.js (id, amount, dailyPercent, days).
// Khi đổi gói trong frontend phải đổi cả bảng PLANS bên dưới.
routerAdd("POST", "/api/aegis/purchase", (c) => {
  const COMMISSION = 15000;
  const PLANS = {
    "sv-11": { name: "Gói Khởi Đầu", amount: 100000, dailyPercent: 17, days: 15 },
    "sv-12": { name: "Gói Tăng Tốc", amount: 500000, dailyPercent: 17.5, days: 20 },
    "sv-13": { name: "Gói Chuyên Nghiệp", amount: 1000000, dailyPercent: 18, days: 25 },
    "sv-14": { name: "Gói Chiến Lược", amount: 5000000, dailyPercent: 18.5, days: 30 },
    "sv-15": { name: "Gói VIP Doanh Nghiệp", amount: 20000000, dailyPercent: 19, days: 45 },
  };

  const info = $apis.requestInfo(c);
  const authRecord = info.authRecord;
  if (!authRecord) throw new UnauthorizedError("Bạn cần đăng nhập để mở gói.");

  const planId = String((info.data || {}).planId || "");
  const plan = Object.prototype.hasOwnProperty.call(PLANS, planId) ? PLANS[planId] : null;
  if (!plan) throw new BadRequestError("Gói đầu tư không hợp lệ.");

  const uid = authRecord.getId();
  let outcome = "ok";
  let newBalance = 0;
  let commissionPaid = false;

  $app.dao().runInTransaction((txDao) => {
    const profiles = txDao.findRecordsByFilter("profiles", "user = {:u}", "", 1, 0, { u: uid });
    if (profiles.length === 0) { outcome = "no_profile"; return; }
    const profile = profiles[0];

    const balance = Number(profile.get("balance")) || 0;
    if (balance < plan.amount) { outcome = "insufficient"; return; }

    const previous = txDao.findRecordsByFilter("purchases", "user = {:u}", "", 1, 0, { u: uid });
    const isFirstPurchase = previous.length === 0;

    const purchase = new Record(txDao.findCollectionByNameOrId("purchases"));
    purchase.set("user", uid);
    purchase.set("planId", planId);
    purchase.set("planName", plan.name);
    purchase.set("amount", plan.amount);
    purchase.set("dailyPercent", plan.dailyPercent);
    purchase.set("days", plan.days);
    purchase.set("expectedProfit", Math.round(plan.amount * plan.dailyPercent * plan.days / 100));
    purchase.set("status", "active");
    txDao.saveRecord(purchase);

    const invest = new Record(txDao.findCollectionByNameOrId("transactions"));
    invest.set("user", uid);
    invest.set("kind", "invest");
    invest.set("amount", -plan.amount);
    invest.set("note", "Mở " + plan.name);
    txDao.saveRecord(invest);

    newBalance = balance - plan.amount;
    profile.set("balance", newBalance);
    profile.set("totalInvested", (Number(profile.get("totalInvested")) || 0) + plan.amount);
    txDao.saveRecord(profile);

    // Hoa hồng F1: một lần cho mỗi F1, khi mở gói đầu tiên. Người mời lấy từ profiles.referredBy.
    if (!isFirstPurchase) return;
    const code = String(profile.get("referredBy") || "").trim().toUpperCase();
    if (!code) return;

    const note = "Hoa hồng F1: " + uid;
    const paid = txDao.findRecordsByFilter(
      "transactions", "kind = 'commission' && note = {:n}", "", 1, 0, { n: note }
    );
    if (paid.length > 0) return;

    const referrers = txDao.findRecordsByFilter("profiles", "inviteCode = {:c}", "", 1, 0, { c: code });
    if (referrers.length === 0) return;
    const referrer = referrers[0];
    const referrerUserId = referrer.get("user");
    if (!referrerUserId || referrerUserId === uid) return;

    const commission = new Record(txDao.findCollectionByNameOrId("transactions"));
    commission.set("user", referrerUserId);
    commission.set("kind", "commission");
    commission.set("amount", COMMISSION);
    commission.set("note", note);
    txDao.saveRecord(commission);

    referrer.set("balance", (Number(referrer.get("balance")) || 0) + COMMISSION);
    txDao.saveRecord(referrer);
    commissionPaid = true;
  });

  if (outcome === "no_profile") throw new BadRequestError("Chưa có hồ sơ tài khoản, vui lòng đăng nhập lại.");
  if (outcome === "insufficient") throw new BadRequestError("Số dư không đủ để mở gói này.");
  return c.json(200, { ok: true, planId: planId, balance: newBalance, commissionPaid: commissionPaid });
}, $apis.requireRecordAuth("users"));
