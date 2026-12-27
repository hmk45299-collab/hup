import { useCallback, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/Auth";
import Layout from "./components/Layout";
import { api } from "./lib/api";
import { WELCOME_BONUS } from "./lib/data";
import { money } from "./lib/format";
import { Modal } from "./components/ui";
import { IconGift, IconSpark } from "./components/Icons";

import Home from "./pages/Home";
import Plans from "./pages/Plans";
import Deposit from "./pages/Deposit";
import Withdraw from "./pages/Withdraw";
import Orders from "./pages/Orders";
import Team from "./pages/Team";
import Checkin from "./pages/Checkin";
import Account from "./pages/Account";
import About from "./pages/About";
import Support from "./pages/Support";

function readRoute() {
  const hash = window.location.hash.replace(/^#/, "").split("?")[0];
  return hash.startsWith("/") ? hash : "/";
}

function useHashRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const navigate = useCallback((path) => {
    window.location.hash = path;
  }, []);
  return [route, navigate];
}

const WELCOME_KEY = "aegis-welcome-gift-v2";

function WelcomeGift() {
  const { user, reloadProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState("checking");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return undefined;
    try {
      if (localStorage.getItem(WELCOME_KEY)) return undefined;
    } catch {
      return undefined;
    }
    const timer = window.setTimeout(() => setOpen(true), 1200);
    return () => window.clearTimeout(timer);
  }, [user]);

  useEffect(() => {
    if (!open || !user) return undefined;
    let alive = true;
    setState("checking");
    api
      .list("transactions", {
        filter: `user="${user.id}" && kind="bonus"`,
        perPage: 1,
        fields: "id",
      })
      .then((res) => {
        if (!alive) return;
        setState((res.items || []).length > 0 ? "claimed" : "ready");
      })
      .catch(() => alive && setState("ready"));
    return () => {
      alive = false;
    };
  }, [open, user]);

  function close() {
    try {
      localStorage.setItem(WELCOME_KEY, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
  }

  async function claim() {
    if (!user || state === "claiming") return;
    setState("claiming");
    setError("");
    try {
      // Server tu kiem tra da nhan chua va cong 20.000d vao so du.
      await api.aegis("welcome-gift", {});
      await reloadProfile();
      setState("done");
    } catch (err) {
      const message = err?.message || "";
      if (/đã nhận|rồi/i.test(message)) {
        setState("claimed");
      } else {
        setState("ready");
        setError(message || "Chưa nhận được quà, bạn thử lại giúp mình nhé.");
      }
    }
  }

  return (
    <Modal open={open} onClose={close} title="Quà chào mừng" maxWidth={440}>
      <div className="gift-card">
        <span className="gift-icon">
          <IconGift size={30} />
        </span>
        <h3>
          Kỷ niệm 7 năm — tặng <span className="grad">{money(WELCOME_BONUS)}</span>
        </h3>
        <p className="muted small">
          Món quà chào mừng dành cho thành viên mới, cộng thẳng vào số dư khả dụng ngay sau khi nhận.
        </p>

        {state === "done" ? (
          <>
            <p className="strong accent mt-12">{money(WELCOME_BONUS)} đã được cộng vào số dư của bạn.</p>
            <button type="button" className="btn btn-primary btn-block mt-16" onClick={close}>
              Bắt đầu khám phá
            </button>
          </>
        ) : state === "claimed" ? (
          <>
            <p className="muted small mt-12">Bạn đã nhận quà chào mừng trước đó rồi nhé.</p>
            <button type="button" className="btn btn-ghost btn-block mt-16" onClick={close}>
              Đóng
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary btn-block btn-lg mt-16"
              disabled={state === "claiming" || state === "checking"}
              onClick={claim}
            >
              <IconSpark size={17} />
              {state === "claiming" ? "Đang cộng tiền…" : `Nhận ngay ${money(WELCOME_BONUS)}`}
            </button>
            {error && <p className="err-text">{error}</p>}
            <button type="button" className="link-btn mt-12" onClick={close}>
              Để sau, xem nền tảng trước
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

function Routes() {
  const [route, navigate] = useHashRoute();

  useEffect(() => {
    if (!window.location.hash.startsWith("#/")) window.location.hash = "/";
  }, [route]);

  let page;
  switch (route) {
    case "/dau-tu":
      page = <Plans navigate={navigate} />;
      break;
    case "/nap-tien":
      page = <Deposit navigate={navigate} />;
      break;
    case "/rut-tien":
      page = <Withdraw navigate={navigate} />;
      break;
    case "/don-hang":
      page = <Orders navigate={navigate} />;
      break;
    case "/doi-nhom":
      page = <Team navigate={navigate} />;
      break;
    case "/diem-danh":
      page = <Checkin navigate={navigate} />;
      break;
    case "/tai-khoan":
      page = <Account navigate={navigate} />;
      break;
    case "/ve-chung-toi":
      page = <About navigate={navigate} />;
      break;
    case "/ho-tro":
      page = <Support navigate={navigate} />;
      break;
    default:
      page = <Home navigate={navigate} />;
  }

  return (
    <Layout route={route} navigate={navigate}>
      {page}
      <WelcomeGift />
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  );
}
