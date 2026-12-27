import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";
import {
  DEPOSIT_AMOUNTS,
  DEPOSIT_MIN,
  DEPOSIT_TTL_MINUTES,
  bankOf,
  makeOrderCode,
  qrUrl,
} from "../lib/data";
import { dateTime, money, shortMoney } from "../lib/format";
import { useCopy } from "../components/ui";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconCopy,
  IconQr,
  IconRefresh,
  IconWallet,
} from "../components/Icons";

const STATUS_TEXT = {
  pending: "Đang chờ",
  credited: "Đã cộng tiền",
  approved: "Đã cộng tiền",
  expired: "Hết hạn",
  failed: "Lỗi",
};

function isCredited(status) {
  return status === "credited" || status === "approved";
}

function toTime(value) {
  if (!value) return 0;
  const t = new Date(String(value).replace(" ", "T")).getTime();
  return Number.isFinite(t) ? t : 0;
}

function isExpiredByTime(deposit, now) {
  if (!deposit?.expiresAt) return false;
  return now >= toTime(deposit.expiresAt);
}

export default function Deposit({ navigate }) {
  const { user, profile, reloadProfile } = useAuth();
  const { copied, copy } = useCopy();

  const [amount, setAmount] = useState(50000);
  const [custom, setCustom] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(null);
  const [list, setList] = useState([]);
  const [now, setNow] = useState(() => Date.now());
  const [justCredited, setJustCredited] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const pollRef = useRef(null);
  const expiredMarked = useRef(new Set());
  const activeRef = useRef(null);
  activeRef.current = active;

  const loadHistory = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.list("deposits", {
        filter: `user="${user.id}"`,
        sort: "-created",
        perPage: 15,
        fields: "id,orderCode,amount,status,created,expiresAt,creditedAt",
      });
      const items = res.items || [];
      setList(items);
      // Neu chua co lenh dang hien thi -> khoi phuc lenh pending moi nhat (ke ca da qua 15 phut)
      if (!activeRef.current) {
        const pending = items.find((d) => d.status === "pending");
        if (pending) setActive(pending);
      } else {
        const fresh = items.find((d) => d.id === activeRef.current.id);
        if (fresh && (fresh.status !== activeRef.current.status || fresh.amount !== activeRef.current.amount)) {
          setActive((prev) => (prev && prev.id === fresh.id && prev.status === "pending" && fresh.status === "pending" ? prev : fresh));
        }
      }
    } catch {
      /* bo qua - thu lai o lan sau */
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    loadHistory();
    return undefined;
  }, [user, loadHistory]);

  // Dong ho dem nguoc
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Poll trang thai lenh dang cho (4s/lan, loi mang thi gian nhip 8s)
  useEffect(() => {
    if (!user || !active || active.status !== "pending") return undefined;
    let stopped = false;

    async function tick() {
      if (stopped) return;
      try {
        const fresh = await api.get("deposits", active.id, {
          fields: "id,orderCode,amount,status,created,expiresAt,creditedAt",
        });
        if (stopped) return;
        if (fresh.status !== "pending") {
          setActive(fresh);
          if (isCredited(fresh.status)) {
            setJustCredited(true);
            await reloadProfile();
          }
          loadHistory();
          return;
        }
        pollRef.current = window.setTimeout(tick, 4000);
      } catch {
        if (!stopped) pollRef.current = window.setTimeout(tick, 8000);
      }
    }

    pollRef.current = window.setTimeout(tick, 1500);

    const onVisible = () => {
      if (document.visibilityState === "visible" && !stopped) {
        window.clearTimeout(pollRef.current);
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      stopped = true;
      window.clearTimeout(pollRef.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user, active?.id, active?.status, reloadProfile, loadHistory]);

  // Lenh pending qua 15 phut: Van giu lai de webhook co the ghi nhan tre.
  // Chi danh dau het han khi nguoi dung bam huy hoac tao lenh moi.
  const chosen = custom ? Number(custom.replace(/[^0-9]/g, "")) : amount;
  const remaining = active?.expiresAt
    ? Math.max(0, Math.floor((toTime(active.expiresAt) - now) / 1000))
    : 0;
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const overTime = active?.status === "pending" && isExpiredByTime(active, now);
  const progress = active?.expiresAt
    ? Math.max(
        0,
        Math.min(
          100,
          (1 - remaining / (DEPOSIT_TTL_MINUTES * 60)) * 100
        )
      )
    : 0;

  const bank = useMemo(() => (active ? bankOf(active.orderCode) : null), [active]);

  async function createOrder() {
    if (!user) return;
    if (!chosen || chosen < DEPOSIT_MIN) {
      setError(`Số tiền nạp tối thiểu là ${shortMoney(DEPOSIT_MIN)} ₫.`);
      return;
    }
    setCreating(true);
    setError("");
    try {
      const orderCode = makeOrderCode();
      const expiresAt = new Date(Date.now() + DEPOSIT_TTL_MINUTES * 60 * 1000).toISOString();
      const record = await api.create("deposits", {
        user: user.id,
        orderCode,
        amount: chosen,
        transferContent: orderCode,
        status: "pending",
        expiresAt,
      });
      setJustCredited(false);
      setActive(record);
      setCustom("");
      await loadHistory();
    } catch (err) {
      setError(err?.message || "Không tạo được lệnh nạp. Vui lòng thử lại.");
    } finally {
      setCreating(false);
    }
  }

  async function cancelActive() {
    if (!active || cancelling) return;
    setCancelling(true);
    try {
      await api.update("deposits", active.id, { status: "expired" });
      setActive({ ...active, status: "expired" });
      await loadHistory();
    } catch (err) {
      setError(err?.message || "Không hủy được lệnh.");
    } finally {
      setCancelling(false);
    }
  }

  function startNew() {
    setActive(null);
    setJustCredited(false);
    setError("");
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 30);
  }

  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  if (!user) {
    return (
      <div className="page">
        <header className="page-head">
          <span className="kicker">NẠP TIỀN TỰ ĐỘNG</span>
          <h1>Nạp tiền</h1>
          <p>Tạo lệnh nạp, chuyển khoản đúng nội dung — hệ thống tự động nhận thanh toán và cộng số dư, không cần duyệt tay.</p>
        </header>
        <div className="card pad center">
          <p className="strong">Bạn cần đăng nhập để nạp tiền</p>
          <p className="muted small">
            Đăng ký hoặc đăng nhập ở trang Tài khoản, sau đó quay lại đây để tạo lệnh nạp.
          </p>
          <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-primary mt-16">
            Đến trang Tài khoản
            <IconArrowRight size={16} />
          </a>
        </div>
      </div>
    );
  }

  const activePending = active?.status === "pending";
  const activeCredited = active && isCredited(active.status);

  return (
    <div className="page">
      <header className="page-head">
        <span className="kicker">NẠP TIỀN TỰ ĐỘNG</span>
        <h1>Nạp tiền</h1>
        <p>
          Tạo lệnh nạp, chuyển khoản đúng nội dung — hệ thống tự động nhận thanh toán và cộng số dư, không
          cần nhân viên duyệt và không cần tải ảnh chứng từ.
        </p>
      </header>

      <div className="balance-bar card">
        <span>
          <IconWallet size={20} />
          Số dư hiện tại
        </span>
        <b>{money(profile?.balance || 0)}</b>
      </div>

      {!active && (
        <div className="deposit-grid">
          <section className="card pad amount-panel">
            <div className="panel-head">
              <span className="step-chip">BƯỚC 1</span>
              <h2>Chọn số tiền nạp</h2>
            </div>
            <div className="amount-chips">
              {DEPOSIT_AMOUNTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setAmount(value);
                    setCustom("");
                    setError("");
                  }}
                  className={`amount-chip${chosen === value && !custom ? " is-active" : ""}`}
                >
                  {shortMoney(value)}₫
                </button>
              ))}
            </div>
            <div className="field-wrap">
              <label className="label" htmlFor="deposit-custom">
                Hoặc nhập số tiền khác (VNĐ)
              </label>
              <input
                id="deposit-custom"
                className="field"
                inputMode="numeric"
                placeholder={`Tối thiểu ${shortMoney(DEPOSIT_MIN)}. Ví dụ: 350000`}
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value.replace(/[^0-9]/g, ""));
                  setError("");
                }}
              />
            </div>
            {error && <p className="err-text">{error}</p>}
            <button type="button" className="btn btn-primary btn-block btn-lg mt-16" disabled={creating} onClick={createOrder}>
              {creating ? "Đang tạo lệnh…" : `Tạo lệnh nạp ${money(chosen)}`}
              {!creating && <IconQr size={18} />}
            </button>
            <p className="muted small mt-12">
              Lệnh nạp có hiệu lực {DEPOSIT_TTL_MINUTES} phút · Tối thiểu {money(DEPOSIT_MIN)} · Miễn phí nạp tiền
            </p>
          </section>

          <aside className="card pad side-guide">
            <h3>Nạp tự động hoạt động sao?</h3>
            <ol className="guide-list">
              <li>
                <span>1</span>
                Tạo lệnh nạp — hệ thống sinh mã QR và nội dung chuyển khoản riêng.
              </li>
              <li>
                <span>2</span>
                Chuyển khoản đúng <b>số tiền</b> và đúng <b>nội dung</b> bằng app ngân hàng bất kỳ.
              </li>
              <li>
                <span>3</span>
                Tin ngân hàng khớp lệnh → số dư tự cộng trong vài giây, trang tự cập nhật.
              </li>
            </ol>
            <div className="notice mint">
              <IconClock size={16} />
              <span>Không cần tải ảnh chứng từ, không cần chờ duyệt. Hệ thống dò giao dịch mỗi 4 giây.</span>
            </div>
          </aside>
        </div>
      )}

      {activePending && (
        <section className="card pad pay-panel">
          <div className="pay-head">
            <div>
              <span className="step-chip">BƯỚC 2</span>
              <h2>Quét mã hoặc chuyển khoản</h2>
            </div>
            {overTime ? (
              <span className="badge badge-red">Quá {DEPOSIT_TTL_MINUTES} phút</span>
            ) : (
              <span className="badge badge-gold mono">
                <IconClock size={13} /> {mm}:{ss}
              </span>
            )}
          </div>

          <div className="pay-body">
            <div className="qr-box">
              <div className="qr-frame">
                <img src={qrUrl(active.amount, active.orderCode, bank)} alt="Mã QR chuyển khoản" />
              </div>
              <span className="qr-caption">Quét bằng app ngân hàng</span>
            </div>

            <div className="pay-info">
              {active.expiresAt && !overTime && (
                <div className="countdown-bar" aria-hidden="true">
                  <span style={{ width: `${progress}%` }} />
                </div>
              )}

              <InfoRow label="Ngân hàng" value={bank.name} />
              <InfoRow
                label="Số tài khoản"
                value={bank.accountNumber}
                onCopy={() => copy(bank.accountNumber, "stk")}
                copied={copied === "stk"}
              />
              <InfoRow label="Chủ tài khoản" value={bank.accountHolder} />
              <InfoRow
                label="Số tiền"
                value={money(active.amount)}
                onCopy={() => copy(String(active.amount), "amount")}
                copied={copied === "amount"}
              />
              <InfoRow
                label="Nội dung chuyển khoản"
                value={active.orderCode}
                highlight
                onCopy={() => copy(active.orderCode, "memo")}
                copied={copied === "memo"}
              />

              {overTime ? (
                <div className="notice gold">
                  <IconClock size={16} />
                  <span>
                    Lệnh đã quá {DEPOSIT_TTL_MINUTES} phút. Nếu bạn đã chuyển khoản đúng nội dung, hệ thống vẫn
                    tiếp tục dò và có thể ghi nhận — hoặc hủy lệnh để tạo mã mới.
                  </span>
                </div>
              ) : (
                <div className="notice mint">
                  <IconRefresh size={16} className="spin-slow" />
                  <span>
                    Đang tự động kiểm tra mỗi 4 giây — số dư sẽ tự cập nhật ngay khi nhận được tiền, bạn không
                    cần tải lại trang.
                  </span>
                </div>
              )}

              <p className="muted small">
                Vui lòng chuyển đúng <b>số tiền</b> và <b>nội dung</b> ở trên. Sai nội dung hoặc chuyển thiếu
                tiền thì hệ thống không khớp được lệnh.
              </p>

              {error && <p className="err-text">{error}</p>}

              <div className="pay-actions">
                <button type="button" className="btn btn-ghost" onClick={startNew}>
                  Tạo lệnh khác
                </button>
                <button type="button" className="btn btn-outline-danger" disabled={cancelling} onClick={cancelActive}>
                  {cancelling ? "Đang hủy…" : "Hủy lệnh"}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeCredited && (
        <section className="card pad success-panel">
          <span className="done-ring">
            <IconCheck size={30} />
          </span>
          <h2>Đã nhận tiền, số dư đã được cộng {money(active.amount)}</h2>
          <p className="muted small">
            Mã đơn <span className="mono">{active.orderCode}</span> đã hoàn tất
            {justCredited ? " — số dư phía trên vừa được cập nhật." : "."}
          </p>
          <div className="pay-actions center">
            <button type="button" className="btn btn-primary" onClick={startNew}>
              Tạo lệnh nạp mới
            </button>
          </div>
        </section>
      )}

      {active && active.status === "expired" && (
        <section className="card pad center">
          <p className="strong">Lệnh nạp {active.orderCode} đã hết hạn</p>
          <p className="muted small">
            Thời gian chuyển khoản {DEPOSIT_TTL_MINUTES} phút đã kết thúc. Hãy tạo lệnh mới nếu bạn vẫn muốn nạp tiền.
          </p>
          <button type="button" className="btn btn-primary mt-16" onClick={startNew}>
            Tạo lệnh mới
          </button>
        </section>
      )}

      {active && active.status === "failed" && (
        <section className="card pad center">
          <p className="strong">Lệnh nạp {active.orderCode} gặp lỗi</p>
          <p className="muted small">Hãy tạo lệnh mới để tiếp tục nạp tiền.</p>
          <button type="button" className="btn btn-primary mt-16" onClick={startNew}>
            Tạo lệnh mới
          </button>
        </section>
      )}

      <h2 className="section-title">Lịch sử nạp tiền</h2>
      <div className="stack">
        {list.length === 0 ? (
          <p className="muted small">Chưa có lệnh nạp nào.</p>
        ) : (
          list.map((item) => (
            <div key={item.id} className="card row-card">
              <div>
                <p className="strong small mono">{item.orderCode}</p>
                <p className="muted small">{dateTime(item.created)}</p>
              </div>
              <div className="row-right">
                <b>{money(item.amount)}</b>
                <span
                  className={`badge ${
                    isCredited(item.status)
                      ? "badge-green"
                      : item.status === "pending"
                      ? "badge-gold"
                      : item.status === "failed"
                      ? "badge-red"
                      : "badge-grey"
                  }`}
                >
                  {STATUS_TEXT[item.status] || item.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value, onCopy, copied, highlight }) {
  return (
    <div className={`info-row${highlight ? " is-highlight" : ""}`}>
      <div>
        <span className="info-label">{label}</span>
        <span className="info-value">{value}</span>
      </div>
      {onCopy && (
        <button type="button" className="icon-btn" onClick={onCopy} aria-label={`Sao chép ${label}`}>
          {copied ? <IconCheck size={17} className="accent" /> : <IconCopy size={17} />}
        </button>
      )}
    </div>
  );
}
