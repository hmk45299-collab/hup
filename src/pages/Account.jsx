import { useEffect, useState } from "react";
import { useAuth } from "../context/Auth";
import { money } from "../lib/format";
import { useCopy } from "../components/ui";
import {
  IconArrowRight,
  IconCalendar,
  IconChart,
  IconCheck,
  IconCopy,
  IconHeadset,
  IconInfo,
  IconLogout,
  IconReceipt,
  IconUpload,
  IconUser,
  IconUsers,
  IconWallet,
} from "../components/Icons";

const QUICK_LINKS = [
  { path: "/nap-tien", label: "Nạp tiền", desc: "QR tự động", icon: IconWallet },
  { path: "/rut-tien", label: "Rút tiền", desc: "Về ngân hàng", icon: IconUpload },
  { path: "/dau-tu", label: "Gói đầu tư", desc: "Từ 50.000₫", icon: IconChart },
  { path: "/don-hang", label: "Đơn hàng", desc: "Lịch sử giao dịch", icon: IconReceipt },
  { path: "/doi-nhom", label: "Hoa hồng", desc: "15.000₫ / F1", icon: IconUsers },
  { path: "/diem-danh", label: "Điểm danh", desc: "Thưởng mỗi ngày", icon: IconCalendar },
  { path: "/ve-chung-toi", label: "Về chúng tôi", desc: "Hồ sơ tập đoàn", icon: IconInfo },
  { path: "/ho-tro", label: "Hỗ trợ", desc: "Liên hệ 24/7", icon: IconHeadset },
];

export default function Account({ navigate }) {
  const { user, profile, login, register, logout } = useAuth();
  const { copied, copy } = useCopy();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const query = window.location.hash.split("?")[1];
    if (!query) return;
    const value = new URLSearchParams(query).get("ref");
    if (value) {
      setRef(value.trim().toUpperCase());
      setMode("register");
    }
  }, []);

  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!email.trim() || !password) {
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }
    if (mode === "register") {
      if (password.length < 8) {
        setError("Mật khẩu tối thiểu 8 ký tự.");
        return;
      }
      if (!name.trim()) {
        setError("Vui lòng nhập họ tên hoặc tên hiển thị.");
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, name.trim(), ref);
      }
      setPassword("");
    } catch (err) {
      setError(err?.message || "Không đăng nhập được, kiểm tra lại thông tin.");
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    const inviteCode = profile?.inviteCode || user.id.slice(0, 8).toUpperCase();
    return (
      <div className="page">
        <header className="page-head">
          <span className="kicker">TÀI KHOẢN THÀNH VIÊN</span>
          <h1>Tài khoản</h1>
          <p>Thông tin thành viên, số dư và lối tắt tới mọi mục trong khu vực tài khoản.</p>
        </header>

        <section className="card pad profile-card">
          <div className="profile-head">
            <span className="profile-avatar">{(user.name || user.email || "A").slice(0, 1).toUpperCase()}</span>
            <div className="profile-id">
              <p className="strong">{user.name || "Thành viên"}</p>
              <p className="muted small">{user.email}</p>
              <span className="badge badge-green mt-8">
                <IconCheck size={13} /> Đang hoạt động
              </span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              <IconLogout size={15} />
              Đăng xuất
            </button>
          </div>

          <div className="profile-stats">
            <div>
              <span>Số dư khả dụng</span>
              <b className="accent">{money(profile?.balance || 0)}</b>
            </div>
            <div>
              <span>Tổng đầu tư</span>
              <b>{money(profile?.totalInvested || 0)}</b>
            </div>
            <div>
              <span>Tổng đã rút</span>
              <b>{money(profile?.totalWithdrawn || 0)}</b>
            </div>
          </div>

          <div className="profile-code">
            <div>
              <span className="muted small">Mã giới thiệu của bạn</span>
              <b className="mono">{inviteCode}</b>
              <p className="muted small">Chia sẻ mã này cho bạn bè khi họ đăng ký.</p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => copy(inviteCode, "code")}>
              <IconCopy size={15} />
              {copied === "code" ? "Đã sao chép" : "Sao chép"}
            </button>
          </div>
        </section>

        <h2 className="section-title">Thư mục tài khoản</h2>
        <p className="muted small">Mọi mục trong khu vực tài khoản, mở nhanh tại đây.</p>
        <div className="folder-grid">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <a key={item.path} href={`#${item.path}`} onClick={go(item.path)} className="card folder-tile">
                <span className="folder-icon">
                  <Icon size={18} />
                </span>
                <span>
                  <b>{item.label}</b>
                  <i>{item.desc}</i>
                </span>
              </a>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <span className="kicker">TÀI KHOẢN THÀNH VIÊN</span>
        <h1>Tài khoản</h1>
        <p>Đăng nhập hoặc tạo tài khoản thành viên AEGIS DEFENSE.</p>
      </header>

      <div className="auth-grid">
        <form className="card pad auth-card" onSubmit={submit}>
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab${mode === "login" ? " is-active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              className={`auth-tab${mode === "register" ? " is-active" : ""}`}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Đăng ký
            </button>
          </div>

          {mode === "register" && (
            <div className="field-wrap">
              <label className="label" htmlFor="acc-name">Họ tên / Tên hiển thị</label>
              <input id="acc-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Nguyễn Văn A" />
            </div>
          )}

          <div className="field-wrap">
            <label className="label" htmlFor="acc-email">Email</label>
            <input
              id="acc-email"
              className="field"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@email.com"
            />
          </div>

          <div className="field-wrap">
            <label className="label" htmlFor="acc-pass">Mật khẩu</label>
            <input
              id="acc-pass"
              className="field"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Tối thiểu 8 ký tự" : "••••••••"}
            />
          </div>

          {mode === "register" && (
            <div className="field-wrap">
              <label className="label" htmlFor="acc-ref">Mã giới thiệu (nếu có)</label>
              <input
                id="acc-ref"
                className="field"
                value={ref}
                onChange={(e) => setRef(e.target.value.toUpperCase())}
                placeholder="Nhập mã người mời"
              />
              <p className="muted small mt-8">
                Nhận <b>20.000₫</b> vào số dư khi đăng ký — nhớ nhập mã giới thiệu để người mời cũng được hưởng hoa hồng.
              </p>
            </div>
          )}

          {error && <p className="err-text">{error}</p>}

          <button type="submit" className="btn btn-primary btn-block btn-lg mt-16" disabled={busy}>
            {busy ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
            {!busy && <IconArrowRight size={17} />}
          </button>
        </form>

        <aside className="card pad side-guide">
          <span className="feature-icon">
            <IconUser size={20} />
          </span>
          <h3>Thành viên mới nhận ngay 20.000₫</h3>
          <p className="muted small">
            Đăng ký tài khoản để nhận quà chào mừng, điểm danh hằng ngày và mở gói đầu tư chỉ từ 50.000₫.
          </p>
          <ul className="guide-list plain">
            <li>Nạp tiền tự động qua QR ngân hàng.</li>
            <li>Theo dõi đơn hàng và dòng tiền minh bạch.</li>
            <li>Mời bạn bè nhận 15.000₫ hoa hồng F1.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
