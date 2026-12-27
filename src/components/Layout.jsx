import { useEffect, useState } from "react";
import { useAuth } from "../context/Auth";
import { money } from "../lib/format";
import {
  IconArrowRight,
  IconCalendar,
  IconChart,
  IconClose,
  IconHeadset,
  IconHome,
  IconInfo,
  IconMenu,
  IconReceipt,
  IconShield,
  IconUpload,
  IconUser,
  IconUsers,
  IconWallet,
} from "./Icons";

export const NAV = [
  { path: "/", label: "Trang chủ", icon: IconHome },
  { path: "/dau-tu", label: "Đầu tư", icon: IconChart },
  { path: "/nap-tien", label: "Nạp tiền", icon: IconWallet },
  { path: "/rut-tien", label: "Rút tiền", icon: IconUpload },
  { path: "/don-hang", label: "Đơn hàng", icon: IconReceipt },
  { path: "/doi-nhom", label: "Hoa hồng", icon: IconUsers },
  { path: "/diem-danh", label: "Điểm danh", icon: IconCalendar },
  { path: "/tai-khoan", label: "Tài khoản", icon: IconUser },
  { path: "/ve-chung-toi", label: "Về chúng tôi", icon: IconInfo },
  { path: "/ho-tro", label: "Hỗ trợ", icon: IconHeadset },
];

const DESKTOP_NAV = NAV.slice(0, 7);
const TAB_NAV = [NAV[0], NAV[1], NAV[2], NAV[4], NAV[7]];

export function Brand({ onClick }) {
  return (
    <a className="brand" href="#/" onClick={onClick} aria-label="AEGIS DEFENSE — trang chủ">
      <span className="brand-mark">
        <IconShield size={22} />
      </span>
      <span className="brand-text">
        <b>AEGIS</b>
        <i>DEFENSE</i>
      </span>
    </a>
  );
}

export default function Layout({ route, navigate, children }) {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [route]);

  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="app-shell">

      <header className="site-header">
        <div className="header-inner">
          <Brand />

          <nav className="main-nav" aria-label="Điều hướng chính">
            {DESKTOP_NAV.map((item) => (
              <a
                key={item.path}
                href={`#${item.path}`}
                onClick={go(item.path)}
                className={`nav-link${route === item.path ? " is-active" : ""}`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <a href="#/nap-tien" onClick={go("/nap-tien")} className="balance-chip">
                  <span>Số dư</span>
                  <b>{money(profile?.balance || 0)}</b>
                </a>
                <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="avatar-chip" aria-label="Tài khoản">
                  {(user.name || user.email || "A").slice(0, 1).toUpperCase()}
                </a>
              </>
            ) : (
              <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-primary btn-sm">
                Đăng nhập
              </a>
            )}
            <button type="button" className="icon-btn menu-btn" aria-label="Mở menu" onClick={() => setOpen((v) => !v)}>
              {open ? <IconClose size={20} /> : <IconMenu size={20} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="mobile-sheet">
            <div className="mobile-sheet-grid">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.path}
                    href={`#${item.path}`}
                    onClick={go(item.path)}
                    className={`sheet-link${route === item.path ? " is-active" : ""}`}
                  >
                    <Icon size={18} />
                    {item.label}
                  </a>
                );
              })}
            </div>
            <a href="#/nap-tien" onClick={go("/nap-tien")} className="btn btn-primary btn-block">
              Nạp tiền tự động
              <IconArrowRight size={16} />
            </a>
          </div>
        )}
      </header>

      <main className="site-main">{children}</main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Brand />
            <p>
              Nền tảng đầu tư hạ tầng chiến lược — minh bạch dòng tiền, nạp tiền tự động 24/7 và
              chương trình thành viên đa cấp.
            </p>
          </div>
          <div className="footer-cols">
            <div>
              <h4>Nền tảng</h4>
              <a href="#/dau-tu" onClick={go("/dau-tu")}>Gói đầu tư</a>
              <a href="#/nap-tien" onClick={go("/nap-tien")}>Nạp tiền</a>
              <a href="#/rut-tien" onClick={go("/rut-tien")}>Rút tiền</a>
              <a href="#/diem-danh" onClick={go("/diem-danh")}>Điểm danh</a>
            </div>
            <div>
              <h4>Thành viên</h4>
              <a href="#/doi-nhom" onClick={go("/doi-nhom")}>Hoa hồng đội nhóm</a>
              <a href="#/don-hang" onClick={go("/don-hang")}>Đơn hàng</a>
              <a href="#/tai-khoan" onClick={go("/tai-khoan")}>Tài khoản</a>
            </div>
            <div>
              <h4>Công ty</h4>
              <a href="#/ve-chung-toi" onClick={go("/ve-chung-toi")}>Về chúng tôi</a>
              <a href="#/ho-tro" onClick={go("/ho-tro")}>Hỗ trợ 24/7</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 AEGIS DEFENSE. Tập đoàn Kỹ thuật Quốc phòng AEGIS.</span>
          <span className="footer-status">
            <i />
            Hệ thống nạp tự động đang hoạt động
          </span>
        </div>
      </footer>

      <nav className="tabbar" aria-label="Điều hướng nhanh">
        {TAB_NAV.map((item) => {
          const Icon = item.icon;
          const isCenter = item.path === "/nap-tien";
          return (
            <a
              key={item.path}
              href={`#${item.path}`}
              onClick={go(item.path)}
              className={`tab-item${isCenter ? " is-center" : ""}${route === item.path ? " is-active" : ""}`}
            >
              <span className="tab-icon">
                <Icon size={isCenter ? 22 : 20} />
              </span>
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
