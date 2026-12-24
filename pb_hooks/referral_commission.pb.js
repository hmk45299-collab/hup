/// <reference path="../pb_data/types.d.ts" />

// Hoa hồng F1: khi thành viên được mời mở gói đầu tiên, người mời nhận 15.000đ (một lần cho mỗi F1).
// Chạy trên server vì quy tắc API của `profiles` không cho client cộng tiền cho người khác.
onRecordAfterCreateRequest((e) => {
  const COMMISSION = 15000;
  try {
    const buyerId = e.record.get("user");
    if (!buyerId) return;

    const dao = $app.dao();
    const note = "Hoa hồng F1: " + buyerId;

    // Mỗi F1 chỉ tính một lần.
    const paid = dao.findRecordsByFilter(
      "transactions", "kind = 'commission' && note = {:note}", "", 1, 0, { note: note }
    );
    if (paid.length > 0) return;

    // Mã người mời lấy từ profiles.referredBy của người mua. Không dùng bảng `referrals`
    // vì quy tắc API cho phép bất kỳ tài khoản nào tự tạo bản ghi ở đó (có thể giả mạo F1).
    let code = "";
    const buyerProfiles = dao.findRecordsByFilter(
      "profiles", "user = {:u}", "", 1, 0, { u: buyerId }
    );
    if (buyerProfiles.length > 0) code = String(buyerProfiles[0].get("referredBy") || "");
    code = code.trim().toUpperCase();
    if (!code) return;

    const referrers = dao.findRecordsByFilter(
      "profiles", "inviteCode = {:c}", "", 1, 0, { c: code }
    );
    if (referrers.length === 0) return;
    const referrerProfile = referrers[0];
    const referrerUserId = referrerProfile.get("user");
    if (!referrerUserId || referrerUserId === buyerId) return;

    dao.runInTransaction((txDao) => {
      const txnCollection = txDao.findCollectionByNameOrId("transactions");
      const txn = new Record(txnCollection);
      txn.set("user", referrerUserId);
      txn.set("kind", "commission");
      txn.set("amount", COMMISSION);
      txn.set("note", note);
      txDao.saveRecord(txn);

      referrerProfile.set("balance", (Number(referrerProfile.get("balance")) || 0) + COMMISSION);
      txDao.saveRecord(referrerProfile);
    });
  } catch (err) {
    console.log("referral_commission failed: " + err);
  }
}, "purchases");
