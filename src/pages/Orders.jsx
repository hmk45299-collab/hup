import { useEffect, useState } from "react";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";
import { TX_LABELS } from "../lib/data";
import { dateTime, money } from "../lib/format";
import { IconArrowRight, IconReceipt } from "../components/Icons";

export default function Orders({ navigate }) {
  const { user } = useAuth();
  const [purchases, setPurchases] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    setLoading(true);
    Promise.all([
      api.list("purchases", { filter: `user="${user.id}"`, sort: "-created", perPage: 30 }),
      api.list("transactions", { filter: `user="${user.id}"`, sort: "-created", perPage: 50 }),
    ])
      .then(([p, t]) => {
        if (!alive) return;
        setPurchases(p.items || []);
        setTransactions(t.items || []);
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user]);

  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  if (!user) {
    return (
      <div className="page">
        <header className="page-head">
          <span className="kicker">ĐƠN HÀNG</span>
          <h1>Đơn hàng</h1>
          <p>Đăng nhập để xem đơn hàng và toàn bộ dòng tiền vào ra của tài khoản.</p>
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
        <span className="kicker">ĐƠN HÀNG</span>
        <h1>Đơn hàng</h1>
        <p>Toàn bộ gói đầu tư đã mở và biến động dòng tiền của tài khoản.</p>
      </header>

      <h2 className="section-title first">Gói đầu tư đã mở</h2>
      <div className="stack">
        {loading ? (
          <p className="muted small">Đang tải…</p>
        ) : purchases.length === 0 ? (
          <div className="card pad center">
            <p className="strong">Chưa có đơn hàng</p>
            <a href="#/dau-tu" onClick={go("/dau-tu")} className="btn btn-primary mt-16">
              Xem các gói đầu tư
              <IconArrowRight size={16} />
            </a>
          </div>
        ) : (
          purchases.map((item) => (
            <div key={item.id} className="card row-card">
              <div>
                <p className="strong">{item.planName}</p>
                <p className="muted small">
                  {dateTime(item.created)} · {item.dailyPercent}%/ngày · {item.days} ngày
                </p>
              </div>
              <div className="row-right">
                <b className="accent">{money(item.amount)}</b>
                <span
                  className={`badge ${
                    item.status === "active" ? "badge-green" : item.status === "pending" ? "badge-gold" : "badge-grey"
                  }`}
                >
                  {item.status === "active" ? "Đang chạy" : item.status === "pending" ? "Chờ duyệt" : "Hoàn tất"}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <h2 className="section-title">
        <IconReceipt size={18} />
        Lịch sử giao dịch
      </h2>
      <div className="stack">
        {transactions.length === 0 ? (
          <p className="muted small">Chưa có giao dịch nào.</p>
        ) : (
          transactions.map((tx) => (
            <div key={tx.id} className="card row-card">
              <div>
                <p className="strong small">{TX_LABELS[tx.kind] || tx.kind}</p>
                <p className="muted small">
                  {dateTime(tx.created)}
                  {tx.note ? ` · ${tx.note}` : ""}
                </p>
              </div>
              <b className={`amount ${tx.amount >= 0 ? "plus" : "minus"}`}>
                {tx.amount >= 0 ? "+" : "−"}
                {money(Math.abs(tx.amount || 0))}
              </b>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
