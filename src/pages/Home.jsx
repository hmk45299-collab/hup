import PlanCard from "../components/PlanCard";
import { PLANS } from "../lib/data";
import {
  IconArrowRight,
  IconLock,
  IconQr,
  IconUsers,
  IconChart,
} from "../components/Icons";

const FEATURES = [
  {
    icon: IconQr,
    title: "Nạp tiền tự động",
    text: "Chọn số tiền, hệ thống sinh mã QR và nội dung chuyển khoản riêng. Tiền về là số dư cộng ngay, không cần chờ duyệt tay.",
  },
  {
    icon: IconChart,
    title: "Lãi suất theo ngày",
    text: "Năm gói từ 50.000₫ đến 10.000.000₫, lãi 17% – 19% mỗi ngày, kỳ hạn 15 – 45 ngày. Từng ngày lãi hiển thị rõ trong mục Đơn hàng.",
  },
  {
    icon: IconUsers,
    title: "Hoa hồng đội nhóm",
    text: "Mỗi F1 mở gói đầu tiên, bạn nhận 15.000₫ cộng thẳng vào số dư. Nhiệm vụ điểm danh và mốc đội nhóm có thưởng riêng.",
  },
  {
    icon: IconLock,
    title: "Sao kê minh bạch",
    text: "Mọi giao dịch đều có mã đối soát riêng, lịch sử nạp – rút – mở gói tra cứu được bất cứ lúc nào.",
  },
];

const STEPS = [
  { n: "01", title: "Tạo tài khoản", text: "Đăng ký trong 30 giây. Có mã giới thiệu thì nhập để người mời cùng nhận hoa hồng." },
  { n: "02", title: "Nạp tiền bằng QR", text: "Chọn số tiền, quét QR MSB và chuyển đúng nội dung. Hệ thống tự nhận và cộng số dư." },
  { n: "03", title: "Mở gói & theo dõi lãi", text: "Chọn gói theo số dư, kích hoạt ngay và xem lãi từng ngày trong mục Đơn hàng." },
];

const STATS = [
  { value: "50.000₫", label: "Vốn tối thiểu" },
  { value: "17 – 19%", label: "Lãi mỗi ngày" },
  { value: "15 – 45", label: "Ngày kỳ hạn" },
  { value: "24/7", label: "Nạp tiền tự động" },
];

export default function Home({ navigate }) {
  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="page-home">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">AEGIS DEFENSE · NỀN TẢNG ĐẦU TƯ HẠ TẦNG</span>
          <h1>
            Vốn của bạn vận hành trong những <em>hệ thống thiết yếu.</em>
          </h1>
          <p className="hero-sub">
            AEGIS DEFENSE đồng hành cùng nhà đầu tư cá nhân trong các hạng mục công nghệ, an ninh mạng và
            hạ tầng trọng yếu — nạp tiền tự động, lãi suất theo ngày và sao kê từng đơn.
          </p>
          <div className="hero-cta">
            <a href="#/dau-tu" onClick={go("/dau-tu")} className="btn btn-primary btn-lg">
              Xem gói đầu tư
              <IconArrowRight size={17} />
            </a>
            <a href="#/nap-tien" onClick={go("/nap-tien")} className="btn btn-ghost btn-lg">
              Nạp tiền tự động
            </a>
          </div>
          <p className="hero-note">
            Vốn tối thiểu 50.000₫ · Kỳ hạn 15 – 45 ngày · Hoa hồng F1 15.000₫
          </p>
        </div>

        <aside className="hero-card" aria-label="Bản xem trước tài khoản đầu tư">
          <div className="hero-card-head">
            <span className="hero-card-title">Tài khoản đầu tư</span>
            <span className="badge badge-green">Đang hoạt động</span>
          </div>

          <div className="hero-balance">
            <span>Tổng giá trị hiện tại</span>
            <b>11.540.000₫</b>
            <i>+9.040.000₫ lãi tích lũy kỳ này</i>
          </div>

          <div className="hero-holdings">
            <div className="holding-row">
              <div className="holding-head">
                <span>Gói Chiến Lược</span>
                <b>2.000.000₫</b>
              </div>
              <div className="holding-bar">
                <span style={{ width: "74%" }} />
              </div>
              <div className="holding-meta">
                <span>18,5% / ngày</span>
                <span>22 / 30 ngày</span>
              </div>
            </div>

            <div className="holding-row">
              <div className="holding-head">
                <span>Gói Chuyên Nghiệp</span>
                <b>500.000₫</b>
              </div>
              <div className="holding-bar">
                <span style={{ width: "40%" }} />
              </div>
              <div className="holding-meta">
                <span>18% / ngày</span>
                <span>10 / 25 ngày</span>
              </div>
            </div>
          </div>

          <div className="hero-card-foot">
            <span>Lãi hôm nay</span>
            <b>+460.000₫</b>
          </div>
        </aside>
      </section>

      <section className="stat-band" aria-label="Thông số nền tảng">
        {STATS.map((s) => (
          <div key={s.label} className="stat-band-item">
            <b>{s.value}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </section>

      <section className="section">
        <div className="section-head">
          <span className="kicker">VÌ SAO CHỌN AEGIS</span>
          <h2>Vận hành như một quỹ vốn, không phải một trò chơi</h2>
          <p className="section-sub">
            Mỗi đồng vốn vào đều có mã đối soát, mỗi ngày lãi đều nhìn thấy được. Không hứa hẹn, chỉ hiển thị số liệu.
          </p>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <article key={f.title} className="card feature-card">
                <span className="feature-icon">
                  <Icon size={20} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head row">
          <div>
            <span className="kicker">GÓI ĐẦU TƯ</span>
            <h2>Chọn kỳ hạn theo dòng tiền của bạn</h2>
          </div>
          <a href="#/dau-tu" onClick={go("/dau-tu")} className="link-more">
            Xem tất cả
            <IconArrowRight size={15} />
          </a>
        </div>
        <div className="plan-grid">
          {PLANS.map((plan, i) => (
            <PlanCard key={plan.id} plan={plan} index={i} onOpen={go("/dau-tu")} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <span className="kicker">QUY TRÌNH</span>
          <h2>Ba bước từ đăng ký đến ngày đầu nhận lãi</h2>
        </div>
        <div className="steps-grid">
          {STEPS.map((s) => (
            <article key={s.n} className="step-card">
              <span className="step-n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="cta-band">
          <div className="cta-copy">
            <span className="kicker">CHƯƠNG TRÌNH THÀNH VIÊN</span>
            <h2>
              Mời bạn bè — nhận <em>15.000₫</em> cho mỗi F1 mở gói đầu tiên
            </h2>
            <p>
              Mỗi người bạn giới thiệu thành công, hoa hồng cộng thẳng vào số dư. Điểm danh mỗi ngày và
              các mốc đội nhóm có thưởng thêm.
            </p>
            <div className="cta-actions">
              <a href="#/doi-nhom" onClick={go("/doi-nhom")} className="btn btn-light">
                Xem hoa hồng &amp; nhiệm vụ
                <IconArrowRight size={16} />
              </a>
              <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-outline-light">
                Tạo tài khoản
              </a>
            </div>
          </div>
          <dl className="cta-figures">
            <div>
              <dt>Hoa hồng F1</dt>
              <dd>15.000₫</dd>
            </div>
            <div>
              <dt>Quà chào mừng</dt>
              <dd>20.000₫</dd>
            </div>
            <div>
              <dt>Điểm danh mỗi ngày</dt>
              <dd>5.000₫</dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
