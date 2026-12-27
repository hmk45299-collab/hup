import { useCallback, useEffect, useState } from "react";
import PlanCard from "../components/PlanCard";
import { Modal, StatRow, useCopy } from "../components/ui";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";
import { PLANS } from "../lib/data";
import { dateTime, money, shortMoney } from "../lib/format";
import { IconArrowRight, IconCheck, IconSpark } from "../components/Icons";

export default function Plans({ navigate }) {
  const { user, profile, reloadProfile } = useAuth();
  const [tab, setTab] = useState("plans");
  const [selected, setSelected] = useState(null);
  const [owned, setOwned] = useState([]);
  const [loadingOwned, setLoadingOwned] = useState(false);

  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  useEffect(() => {
    if (tab !== "owned" || !user) return undefined;
    let alive = true;
    setLoadingOwned(true);
    api
      .list("purchases", { filter: `user="${user.id}"`, sort: "-created", perPage: 30 })
      .then((res) => alive && setOwned(res.items || []))
      .catch(() => alive && setOwned([]))
      .finally(() => alive && setLoadingOwned(false));
    return () => {
      alive = false;
    };
  }, [tab, user]);

  return (
    <div className="page">
      <header className="page-head">
        <span className="kicker">DANH MỤC ĐẦU TƯ</span>
        <h1>Gói đầu tư</h1>
        <p>
          Gói nhỏ nhất chỉ <b>50.000₫</b> — lãi <b>17%/ngày</b>. Toàn bộ giao dịch được ghi nhận minh
          bạch, kích hoạt ngay từ số dư khả dụng.
        </p>
      </header>

      <div className="stat-strip">
        <div>
          <b>từ 50.000₫</b>
          <span>Vốn tối thiểu</span>
        </div>
        <div>
          <b>17% – 19%</b>
          <span>Lãi mỗi ngày</span>
        </div>
        <div>
          <b>15 – 45 ngày</b>
          <span>Kỳ hạn linh hoạt</span>
        </div>
        <div>
          <b>15.000₫</b>
          <span>Hoa hồng F1</span>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn${tab === "plans" ? " is-active" : ""}`} onClick={() => setTab("plans")}>
          Danh sách gói
        </button>
        <button type="button" className={`tab-btn${tab === "owned" ? " is-active" : ""}`} onClick={() => setTab("owned")}>
          Đã sở hữu
        </button>
      </div>

      {tab === "plans" ? (
        <div className="plan-grid mt-24">
          {PLANS.map((plan, i) => (
            <PlanCard key={plan.id} plan={plan} index={i} onOpen={() => setSelected(plan)} />
          ))}
        </div>
      ) : (
        <div className="stack mt-24">
          {!user ? (
            <div className="card pad center">
              <p className="muted">Đăng nhập để xem các gói bạn đã sở hữu.</p>
              <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-primary mt-12">
                Đăng nhập
              </a>
            </div>
          ) : loadingOwned ? (
            <p className="muted">Đang tải…</p>
          ) : owned.length === 0 ? (
            <div className="card pad center">
              <p className="strong">Bạn chưa sở hữu gói nào</p>
              <p className="muted small">Hãy chọn một gói ở tab Danh sách gói để bắt đầu.</p>
            </div>
          ) : (
            owned.map((p) => (
              <div key={p.id} className="card row-card">
                <div>
                  <p className="strong">{p.planName}</p>
                  <p className="muted small">
                    {dateTime(p.created)} · {p.dailyPercent}%/ngày · {p.days} ngày
                  </p>
                </div>
                <div className="row-right">
                  <b className="accent">{money(p.amount)}</b>
                  <span className={`badge ${p.status === "active" ? "badge-green" : p.status === "pending" ? "badge-gold" : "badge-grey"}`}>
                    {p.status === "active" ? "Đang chạy" : p.status === "pending" ? "Chờ duyệt" : "Hoàn tất"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <PlanModal
        plan={selected}
        onClose={() => setSelected(null)}
        user={user}
        profile={profile}
        reloadProfile={reloadProfile}
        navigate={navigate}
      />
    </div>
  );
}

function PlanModal({ plan, onClose, user, profile, reloadProfile, navigate }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setSubmitting(false);
    setError("");
    setDone(false);
  }, [plan]);

  if (!plan) return null;

  const expected = Math.round((plan.amount * plan.dailyPercent * plan.days) / 100);
  const balance = profile?.balance || 0;
  const notEnough = Boolean(user) && balance < plan.amount;

  async function buy() {
    if (!user || !profile || submitting || notEnough) return;
    setSubmitting(true);
    setError("");
    try {
      // Server tu kiem tra gia goi, tru so du, tao don va tra hoa hong F1.
      await api.aegis("purchase", { planId: plan.id });
      await reloadProfile();
      setDone(true);
    } catch (err) {
      setError(err?.message || "Không mở được gói, vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  const goto = (path) => (e) => {
    e.preventDefault();
    onClose?.();
    navigate(path);
  };

  return (
    <Modal open={Boolean(plan)} onClose={onClose} title={done ? "Mở gói thành công" : plan.name}>
      {done ? (
        <div className="done-state">
          <span className="done-ring">
            <IconCheck size={28} />
          </span>
          <p className="strong">{plan.name} đã được kích hoạt</p>
          <p className="muted small">Xem chi tiết đơn hàng và theo dõi lợi nhuận trong mục Đơn hàng.</p>
          <a href="#/don-hang" onClick={goto("/don-hang")} className="btn btn-primary mt-16">
            Xem đơn hàng
            <IconArrowRight size={16} />
          </a>
        </div>
      ) : (
        <div className="stack">
          <img
            className="plan-modal-media"
            src={plan.image || `/generated/plan-${plan.id}.jpg`}
            alt={plan.name}
          />
          <div className="summary-box">
            <StatRow label="Số tiền đầu tư" value={money(plan.amount)} strong />
            <StatRow label="Lợi nhuận" value={`${String(plan.dailyPercent).replace(".", ",")}% / ngày`} />
            <StatRow label="Thời hạn" value={`${plan.days} ngày`} />
            <StatRow label="Tổng lợi nhuận dự kiến" value={money(expected)} strong />
          </div>
          <div className="summary-box soft">
            <StatRow label="Lãi mỗi ngày" value={money(Math.round((plan.amount * plan.dailyPercent) / 100))} />
            <StatRow label="Số dư khả dụng" value={money(balance)} />
          </div>
          <p className="muted small">{plan.summary}</p>

          {!user && (
            <div className="notice gold">
              <IconSpark size={16} />
              <span>
                Vui lòng <a href="#/tai-khoan" onClick={goto("/tai-khoan")}>đăng nhập</a> để mở gói đầu tư.
              </span>
            </div>
          )}
          {notEnough && (
            <div className="notice gold">
              <IconSpark size={16} />
              <span>
                Số dư không đủ để mở gói này. <a href="#/nap-tien" onClick={goto("/nap-tien")}>Nạp thêm tiền</a>
              </span>
            </div>
          )}
          {error && <p className="err-text">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" disabled={!user || notEnough || submitting} onClick={buy}>
              {submitting ? "Đang xử lý…" : `Mở gói ${shortMoney(plan.amount)}₫`}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
