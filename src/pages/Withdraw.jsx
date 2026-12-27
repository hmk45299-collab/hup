import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";
import { WITHDRAW_FEE_RATE, WITHDRAW_MIN } from "../lib/data";
import { dateTime, money, shortMoney } from "../lib/format";
import { IconArrowRight, IconCheck, IconUpload } from "../components/Icons";

export default function Withdraw({ navigate }) {
  const { user, profile, reloadProfile } = useAuth();
  const [amount, setAmount] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [bankRecordId, setBankRecordId] = useState("");
  const [history, setHistory] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.list("withdrawals", {
        filter: `user="${user.id}"`,
        sort: "-created",
        perPage: 15,
      });
      setHistory(res.items || []);
    } catch {
      /* ignore */
    }
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    api
      .list("bank_accounts", { filter: `user="${user.id}"`, perPage: 1 })
      .then((res) => {
        const item = res.items?.[0];
        if (!alive || !item) return;
        setBankRecordId(item.id);
        setBankName(item.bankName || "");
        setAccountNumber(item.accountNumber || "");
        setAccountHolder(item.accountHolder || "");
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [user]);

  const numeric = Number(amount.replace(/[^0-9]/g, "")) || 0;
  const fee = Math.round(numeric * WITHDRAW_FEE_RATE);
  const net = Math.max(0, numeric - fee);

  async function submit() {
    if (!user || submitting) return;
    if (!numeric || numeric < WITHDRAW_MIN) {
      setError(`Số tiền rút tối thiểu là ${shortMoney(WITHDRAW_MIN)} ₫.`);
      return;
    }
    if (numeric > (profile?.balance || 0)) {
      setError("Số dư không đủ.");
      return;
    }
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      setError("Vui lòng nhập đầy đủ thông tin ngân hàng.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      // Server kiem tra han muc, khung gio rut, so du, dieu kien da mua goi + da nap,
      // tinh phi 3% va ghi lich su.
      const data = await api.aegis("withdraw", {
        amount: numeric,
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolder: accountHolder.trim(),
      });
      try {
        if (bankRecordId) {
          await api.update("bank_accounts", bankRecordId, {
            bankName: bankName.trim(),
            accountNumber: accountNumber.trim(),
            accountHolder: accountHolder.trim(),
          });
        } else {
          const created = await api.create("bank_accounts", {
            user: user.id,
            bankName: bankName.trim(),
            accountNumber: accountNumber.trim(),
            accountHolder: accountHolder.trim(),
          });
          setBankRecordId(created.id);
        }
      } catch {
        /* luu thong tin ngan hang de dien lai lan sau - khong anh huong lenh rut */
      }
      setResult(data || { amount: numeric, fee, net });
      setAmount("");
      await reloadProfile();
      await loadHistory();
    } catch (err) {
      setError(err?.message || "Không gửi được yêu cầu rút tiền.");
    } finally {
      setSubmitting(false);
    }
  }

  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  if (!user) {
    return (
      <div className="page">
        <header className="page-head">
          <span className="kicker">RÚT TIỀN</span>
          <h1>Rút tiền</h1>
          <p>Đăng nhập để tạo yêu cầu rút tiền về tài khoản ngân hàng của bạn.</p>
        </header>
        <div className="card pad center">
          <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-primary">
            Đăng nhập
            <IconArrowRight size={16} />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <span className="kicker">RÚT TIỀN</span>
        <h1>Rút tiền</h1>
        <p>
          Số dư khả dụng: <b>{money(profile?.balance || 0)}</b> · Rút tối thiểu {money(WITHDRAW_MIN)} · Phí rút 3%
        </p>
      </header>

      {result ? (
        <section className="card pad success-panel">
          <span className="done-ring">
            <IconCheck size={28} />
          </span>
          <h2>Đã gửi yêu cầu rút {money(result.amount)}</h2>
          <p className="muted small">
            Phí 3%: {money(result.fee)} · Thực nhận về tài khoản: <b>{money(result.net)}</b>. Yêu cầu đang chờ duyệt.
          </p>
          <div className="pay-actions center">
            <button type="button" className="btn btn-ghost" onClick={() => setResult(null)}>
              Tạo yêu cầu khác
            </button>
          </div>
        </section>
      ) : (
        <div className="withdraw-grid">
          <section className="card pad">
            <div className="field-wrap">
              <label className="label" htmlFor="wd-amount">Số tiền rút (VNĐ)</label>
              <input
                id="wd-amount"
                className="field"
                inputMode="numeric"
                placeholder={`Ví dụ: ${shortMoney(WITHDRAW_MIN)}`}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/[^0-9]/g, ""));
                  setError("");
                }}
              />
              {numeric > 0 && (
                <p className="muted small mt-8">
                  Phí 3%: <b>{money(fee)}</b> · Thực nhận: <b className="accent">{money(net)}</b>
                </p>
              )}
            </div>
            <div className="field-wrap">
              <label className="label" htmlFor="wd-bank">Ngân hàng</label>
              <input id="wd-bank" className="field" placeholder="Ví dụ: Vietcombank" value={bankName} onChange={(e) => setBankName(e.target.value)} />
            </div>
            <div className="field-wrap">
              <label className="label" htmlFor="wd-stk">Số tài khoản</label>
              <input
                id="wd-stk"
                className="field"
                inputMode="numeric"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
            <div className="field-wrap">
              <label className="label" htmlFor="wd-name">Chủ tài khoản</label>
              <input id="wd-name" className="field" value={accountHolder} onChange={(e) => setAccountHolder(e.target.value)} />
            </div>
            {error && <p className="err-text">{error}</p>}
            <button type="button" className="btn btn-primary mt-16" disabled={submitting} onClick={submit}>
              <IconUpload size={17} />
              {submitting ? "Đang gửi yêu cầu…" : `Gửi yêu cầu rút ${numeric ? money(numeric) : ""}`}
            </button>
          </section>

          <aside className="card pad side-guide">
            <h3>Điều kiện rút tiền</h3>
            <ul className="guide-list plain">
              <li>Rút trong khung <b>08:00 – 20:00</b> (giờ Việt Nam).</li>
              <li>Số tiền rút tối thiểu <b>50.000₫</b>, phí rút <b>3%</b>.</li>
              <li>Đã mua ít nhất <b>1 gói đầu tư</b>.</li>
              <li>Đã <b>nạp tối thiểu 100.000₫</b> qua chuyển khoản tự động.</li>
              <li>Thông tin ngân hàng được lưu để dùng lại cho lần sau.</li>
            </ul>
          </aside>
        </div>
      )}

      <h2 className="section-title">Lịch sử rút tiền</h2>
      <div className="stack">
        {history.length === 0 ? (
          <p className="muted small">Chưa có yêu cầu rút tiền.</p>
        ) : (
          history.map((item) => (
            <div key={item.id} className="card row-card">
              <div>
                <p className="strong">{money(item.amount)}</p>
                <p className="muted small">
                  {item.bankName} · {dateTime(item.created)}
                </p>
              </div>
              <span
                className={`badge ${
                  item.status === "approved" ? "badge-green" : item.status === "rejected" ? "badge-red" : "badge-gold"
                }`}
              >
                {item.status === "approved" ? "Đã chi" : item.status === "rejected" ? "Từ chối" : "Chờ duyệt"}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
