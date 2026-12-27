import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";
import { F1_COMMISSION, MISSIONS } from "../lib/data";
import { dateTime, dayKeyOffset, money } from "../lib/format";
import { useCopy } from "../components/ui";
import {
  IconArrowRight,
  IconCheck,
  IconCopy,
  IconGift,
  IconSpark,
  IconTrophy,
  IconUsers,
} from "../components/Icons";

export default function Team({ navigate }) {
  const { user, profile, reloadProfile } = useAuth();
  const { copied, copy } = useCopy();
  const [referrals, setReferrals] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [purchaseCount, setPurchaseCount] = useState(0);
  const [grantedF1, setGrantedF1] = useState(0);
  const [claiming, setClaiming] = useState("");
  const [error, setError] = useState("");

  const inviteCode = profile?.inviteCode || (user ? user.id.slice(0, 8).toUpperCase() : "");
  const inviteLink = inviteCode
    ? `${window.location.origin}/#/tai-khoan?ref=${encodeURIComponent(inviteCode)}`
    : "";

  const load = useCallback(async () => {
    if (!user || !inviteCode) return;
    try {
      const [refRes, txRes, checkRes, purRes] = await Promise.all([
        api.list("referrals", { filter: `referrer="${inviteCode}"`, sort: "-created", perPage: 100 }),
        api.list("transactions", { filter: `user="${user.id}"`, sort: "-created", perPage: 100 }),
        api.list("checkins", { filter: `user="${user.id}"`, sort: "-date", perPage: 120 }),
        api.list("purchases", { filter: `user="${user.id}"`, perPage: 1, fields: "id" }),
      ]);
      setReferrals(refRes.items || []);
      setTransactions(txRes.items || []);
      setCheckins(checkRes.items || []);
      setPurchaseCount((purRes.items || []).length);

      // Dem F1 da thuc su mo goi (server chi tra hoa hong cho nguoi da mua goi)
      try {
        const f1List = (refRes.items || []).filter((r) => r.level === 1);
        const checks = await Promise.all(
          f1List.slice(0, 30).map((r) =>
            api
              .list("purchases", { filter: `user="${r.member}"`, perPage: 1, fields: "id" })
              .then((res) => ((res.items || []).length > 0 ? 1 : 0))
              .catch(() => 0)
          )
        );
        setGrantedF1(checks.reduce((sum, v) => sum + v, 0));
      } catch {
        setGrantedF1(0);
      }
    } catch {
      /* ignore */
    }
  }, [user, inviteCode]);

  useEffect(() => {
    load();
  }, [load]);

  const f1Count = referrals.filter((r) => r.level === 1).length;

  const streak = useMemo(() => {
    const dates = new Set(checkins.map((c) => c.date));
    let count = 0;
    for (let i = 0; dates.has(dayKeyOffset(-i)); i += 1) count += 1;
    return count;
  }, [checkins]);

  const commissionTotal = transactions
    .filter((t) => t.kind === "commission")
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const missionBonusTotal = transactions
    .filter((t) => t.kind === "mission")
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const claimedMissions = useMemo(() => {
    const set = new Set();
    transactions
      .filter((t) => (t.note || "").startsWith("Nhiệm vụ: "))
      .forEach((t) => set.add((t.note || "").replace("Nhiệm vụ: ", "").trim()));
    return set;
  }, [transactions]);

  async function claimMission(mission) {
    if (!user || claiming) return;
    setClaiming(mission.id);
    setError("");
    try {
      // Server kiem tra tien do nhiem vu va cong thuong vao so du.
      await api.aegis("mission", { missionId: mission.id });
      await reloadProfile();
      await load();
    } catch (err) {
      setError(err?.message || "Không nhận được thưởng nhiệm vụ.");
    } finally {
      setClaiming("");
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
          <span className="kicker">HOA HỒNG &amp; ĐỘI NHÓM</span>
          <h1>Hoa hồng &amp; Đội nhóm</h1>
          <p>
            Đăng nhập để nhận hoa hồng F1 và theo dõi đội nhóm của bạn.
          </p>
        </header>
        <div className="card pad center">
          <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-primary">
            Đăng nhập / Đăng ký
            <IconArrowRight size={16} />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <span className="kicker">HOA HỒNG &amp; ĐỘI NHÓM</span>
        <h1>Hoa hồng &amp; Đội nhóm</h1>
        <p>
          Chia sẻ mã giới thiệu — mỗi F1 mở gói đầu tiên, bạn nhận ngay{" "}
          <b>{money(F1_COMMISSION)}</b> vào số dư.
        </p>
      </header>

      <section className="invite-card card">
        <div className="invite-left">
          <span className="badge badge-gold">
            <IconSpark size={13} /> Chương trình hoa hồng
          </span>
          <div className="invite-rate">
            {money(F1_COMMISSION)} <span>hoa hồng F1 · một lần khi F1 mở gói đầu tiên</span>
          </div>
          <p className="muted small">
            Người mời được xác định qua mã giới thiệu lúc đăng ký. Hoa hồng cộng trực tiếp vào số dư khả dụng.
          </p>
          <div className="invite-code-row">
            <div>
              <span className="muted small">Mã giới thiệu của bạn</span>
              <b className="invite-code mono">{inviteCode}</b>
            </div>
            <div className="invite-btns">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => copy(inviteCode, "code")}>
                <IconCopy size={15} />
                {copied === "code" ? "Đã sao chép" : "Sao chép mã"}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(inviteLink, "link")}>
                <IconCopy size={15} />
                {copied === "link" ? "Đã sao chép" : "Sao chép link mời"}
              </button>
            </div>
          </div>
        </div>
        <div className="invite-orb" aria-hidden="true">
          <IconUsers size={36} />
          <span>F1 · {f1Count}</span>
        </div>
      </section>

      <div className="stat-grid">
        <div className="card pad stat-card">
          <span className="stat-label">
            <IconUsers size={17} /> Thành viên F1
          </span>
          <b>{f1Count}</b>
          <span className="muted small">Danh sách đăng ký bằng mã của bạn</span>
        </div>
        <div className="card pad stat-card">
          <span className="stat-label">
            <IconTrophy size={17} /> F1 đã mở gói
          </span>
          <b>{grantedF1}</b>
          <span className="muted small">Đã đủ điều kiện nhận hoa hồng</span>
        </div>
        <div className="card pad stat-card">
          <span className="stat-label">
            <IconGift size={17} /> Hoa hồng đã nhận
          </span>
          <b>{money(commissionTotal)}</b>
          <span className="muted small">Cộng trực tiếp vào số dư</span>
        </div>
        <div className="card pad stat-card">
          <span className="stat-label">
            <IconSpark size={17} /> Thưởng nhiệm vụ
          </span>
          <b>{money(missionBonusTotal)}</b>
          <span className="muted small">
            {claimedMissions.size}/{MISSIONS.length} nhiệm vụ đã nhận
          </span>
        </div>
      </div>

      <h2 className="section-title">Nhiệm vụ nhận thưởng</h2>
      <p className="muted small">Hoàn thành nhiệm vụ là bấm nhận, tiền vào thẳng số dư khả dụng.</p>
      <div className="stack mt-12">
        {MISSIONS.map((mission) => {
          const claimed = claimedMissions.has(mission.id);
          const current = Math.min(
            mission.kind === "f1" ? grantedF1 : mission.kind === "streak" ? streak : mission.kind === "purchases" ? purchaseCount : 0,
            mission.target
          );
          const ready = current >= mission.target && !claimed;
          const percent = Math.round((current / mission.target) * 100);
          return (
            <article key={mission.id} className="card pad mission-card">
              <div className="mission-head">
                <div>
                  <p className="strong">
                    {claimed ? <IconCheck size={16} className="accent" /> : <IconSpark size={16} className="gold" />}
                    {mission.title}
                  </p>
                  <p className="muted small">{mission.desc}</p>
                </div>
                <div className="row-right">
                  <b className="gold">+{money(mission.reward)}</b>
                  {claimed ? (
                    <span className="badge badge-green">Đã nhận</span>
                  ) : ready ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={claiming === mission.id}
                      onClick={() => claimMission(mission)}
                    >
                      {claiming === mission.id ? "Đang cộng…" : "Nhận thưởng"}
                    </button>
                  ) : (
                    <span className="muted small">
                      {current}/{mission.target}
                    </span>
                  )}
                </div>
              </div>
              <div className="progress-track thin">
                <span style={{ width: `${claimed ? 100 : percent}%` }} />
              </div>
            </article>
          );
        })}
      </div>

      {error && <p className="err-text">{error}</p>}

      <h2 className="section-title">Thành viên đội nhóm</h2>
      <div className="stack">
        {referrals.length === 0 ? (
          <div className="card pad">
            <p className="muted small">
              Chưa có thành viên nào dùng mã <b>{inviteCode}</b>. Gửi link mời cho bạn bè để bắt đầu nhận hoa hồng.
            </p>
            <button type="button" className="btn btn-ghost btn-sm mt-12" onClick={() => copy(inviteLink, "link")}>
              <IconCopy size={15} />
              {copied === "link" ? "Đã sao chép link" : "Lấy link mời"}
            </button>
          </div>
        ) : (
          referrals.map((ref) => (
            <div key={ref.id} className="card row-card">
              <div>
                <p className="strong small">{ref.memberName}</p>
                <p className="muted small">{dateTime(ref.created)}</p>
              </div>
              <span className="badge badge-cyan">Cấp {ref.level}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
