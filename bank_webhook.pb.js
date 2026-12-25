/// <reference path="../pb_data/types.d.ts" />

// Tự duyệt lệnh nạp khi ngân hàng báo có tiền vào.
// POST /api/aegis/bank-webhook?token=<BANK_WEBHOOK_TOKEN>
// body chấp nhận nhiều kiểu (Sepay, Casso, PayOS hoặc payload tự chế):
//   { "amount": 200000, "content": "chuyenkhoanabcxyz", "ref": "FT2612..." }
//   { "transferAmount": 200000, "content": "...", "referenceCode": "...", "transferType": "in" }
// Cách hoạt động: tìm lệnh nạp đang `pending` có transferContent nằm trong nội dung chuyển khoản,
// số tiền chuyển >= số tiền lệnh nạp -> đánh dấu `credited`, cộng số dư, ghi transaction.

routerAdd("POST", "/api/aegis/bank-webhook", (c) => {
  const lib = require(`${__hooks}/aegis_lib.js`);

  const info = $apis.requestInfo(c);

  const SECRET = $os.getenv("BANK_WEBHOOK_TOKEN") || "";
  if (!SECRET) throw new InternalServerError("Chưa cấu hình BANK_WEBHOOK_TOKEN.");

  // Nhận token qua ?token=... HOẶC header X-Api-Key / Authorization: Bearer ...
  // (tg_bridge.py gửi token trong header X-Api-Key).
  const h = info.headers || {};
  const authHeader = String(h["Authorization"] || h["authorization"] || "").replace(/^Bearer\s+/i, "");
  const given = String(
    c.queryParam("token") ||
    h["X-Api-Key"] || h["x-api-key"] ||
    authHeader ||
    ""
  ).trim();
  if (given !== SECRET) throw new ForbiddenError("Sai token.");

  const data = info.data || {};

  function pick() {
    for (let i = 0; i < arguments.length; i++) {
      const v = arguments[i];
      if (v !== undefined && v !== null && String(v) !== "") return v;
    }
    return "";
  }

  // Sepay/Casso gửi transferType = "in" cho tiền vào, "out" cho tiền ra -> bỏ qua tiền ra.
  const dir = String(pick(data.transferType, data.type, "in")).toLowerCase();
  if (dir === "out" || dir === "debit") {
    return c.json(200, { ok: true, outcome: "ignored_out" });
  }

  const rawAmount = pick(data.amount, data.transferAmount, data.amountIn, data.amount_in, data.credit, 0);
  const amount = Math.round(Number(String(rawAmount).replace(/[^0-9.-]/g, "")) || 0);
  const content = String(pick(data.content, data.description, data.transferContent, data.memo, "")).trim();
  const ref = String(pick(data.ref, data.referenceCode, data.reference, data.transactionId, data.id, "")).slice(0, 120);
  const norm = content.toLowerCase().replace(/\s+/g, "");

  if (!amount || amount <= 0) throw new BadRequestError("Thiếu amount.");
  if (!norm) throw new BadRequestError("Thiếu content.");

  let outcome = "nomatch";
  let depositId = "";
  let credited = 0;

  $app.dao().runInTransaction((txDao) => {
    // Chống cộng tiền 2 lần cho cùng một giao dịch ngân hàng.
    if (ref) {
      const dup = txDao.findRecordsByFilter("transactions", "kind = 'deposit' && note ~ {:r}", "", 1, 0, { r: ref });
      if (dup.length > 0) { outcome = "duplicate"; return; }
    }

    const pendings = txDao.findRecordsByFilter("deposits", "status = 'pending'", "-created", 200, 0);
    let matched = null;
    for (const d of pendings) {
      const code = String(d.get("transferContent") || d.get("orderCode") || "").toLowerCase().replace(/\s+/g, "");
      if (code && norm.indexOf(code) >= 0) { matched = d; break; }
    }
    if (!matched) { outcome = "nomatch"; return; }
    depositId = matched.getId();

    const need = Number(matched.get("amount")) || 0;
    if (amount < need) { outcome = "underpaid"; return; }

    const profile = lib.profileOf(txDao, matched.get("user"));
    if (!profile) { outcome = "no_profile"; return; }

    matched.set("status", "credited");
    matched.set("creditedAt", new Date().toISOString());
    txDao.saveRecord(matched);

    lib.applyBalance(txDao, profile, "deposit", need, "Nạp tự động" + (ref ? " · " + ref : ""));
    outcome = "ok";
    credited = need;
  });

  return c.json(200, { ok: outcome === "ok", outcome: outcome, depositId: depositId, credited: credited });
});
