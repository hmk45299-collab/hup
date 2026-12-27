import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";
import { CHECKIN_REWARD } from "../lib/data";
import { dayKeyOffset, money, todayKey } from "../lib/format";
import { IconArrowRight, IconCalendar, IconCheck } from "../components/Icons";

const WEEK = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export default function Checkin({ navigate }) {
  const { user, profile, reloadProfile } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.list("checkins", { filter: `user="${user.id}"`, sort: "-date", perPage: 60 });
      setList(res.items || []);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const today = todayKey();
  const checkedToday = list.some((c) => c.date === today);

  const days = useMemo(() => {
    const set = new Set(list.map((c) => c.date));
    return Array.from({ length: 7 }, (_, i) => {
      const offset = -(6 - i);
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const key = dayKeyOffset(offset);
      return {
        key,
        label: WEEK[d.getDay()],
        day: d.getDate(),
        done: set.has(key),
        isToday: key === today,
      };
    });
  }, [list, today]);

  async function checkin() {
    if (!user || !profile || checkedToday || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      // Server tu chot ngay (gio VN), cong 5.000d va ghi lich su.
      await api.aegis("checkin", {});
      await reloadProfile();
      await load();
    } catch (err) {
      setError(err?.message || "Không điểm danh được, vui lòng thử lại.");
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
          <span className="kicker">ĐIỂM DANH</span>
          <h1>Điểm danh</h1>
          <p>Đăng nhập ở trang Tài khoản để nhận thưởng điểm danh mỗi ngày.</p>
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
        <span className="kicker">ĐIỂM DANH MỖI NGÀY</span>
        <h1>Điểm danh</h1>
        <p>
          Điểm danh mỗi ngày để nhận <b>{money(CHECKIN_REWARD)}</b> vào số dư khả dụng.
        </p>
      </header>

      <section className="card pad checkin-card">
        <div className="checkin-week">
          {days.map((d) => (
            <div key={d.key} className={`day-cell${d.done ? " is-done" : ""}${d.isToday ? " is-today" : ""}`}>
              <span className="day-label">{d.label}</span>
              <span className="day-num">{d.day}</span>
              <span className="day-mark">{d.done ? <IconCheck size={13} /> : d.isToday ? "•" : ""}</span>
            </div>
          ))}
        </div>

        <div className="checkin-body">
          <span className="checkin-icon">
            <IconCalendar size={26} />
          </span>
          <h2>{checkedToday ? "Hôm nay bạn đã điểm danh xong" : `Bạn chưa điểm danh ngày ${today}`}</h2>
          <p className="muted small">
            {checkedToday
              ? "Quay lại vào ngày mai để nhận tiếp nhé."
              : `Bấm nút bên dưới để nhận thưởng điểm danh ngày ${today}.`}
          </p>
          {error && <p className="err-text">{error}</p>}
          <button
            type="button"
            className="btn btn-primary btn-lg mt-16"
            disabled={submitting || checkedToday}
            onClick={checkin}
          >
            <IconCalendar size={18} />
            {submitting
              ? "Đang xử lý…"
              : checkedToday
              ? "Đã điểm danh hôm nay"
              : `Điểm danh nhận ${money(CHECKIN_REWARD)}`}
          </button>
        </div>
      </section>

      <h2 className="section-title">Lịch sử điểm danh</h2>
      <div className="stack">
        {loading ? (
          <p className="muted small">Đang tải…</p>
        ) : list.length === 0 ? (
          <p className="muted small">Chưa có lần điểm danh nào.</p>
        ) : (
          list.map((item) => (
            <div key={item.id} className="card row-card">
              <div>
                <p className="strong small">{item.date}</p>
                <p className="muted small">Điểm danh hằng ngày</p>
              </div>
              <b className="amount plus">+{money(item.amount)}</b>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
