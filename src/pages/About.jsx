import { IconArrowRight, IconBolt, IconGlobe, IconLock, IconShield, IconUsers } from "../components/Icons";

const PILLARS = [
  {
    icon: IconShield,
    title: "Kỹ thuật quốc phòng",
    text: "Nghiên cứu và tích hợp hệ thống cảm biến, thiết bị quan sát, giải pháp kỹ thuật chính xác cao phục vụ hạ tầng trọng yếu.",
  },
  {
    icon: IconLock,
    title: "An ninh mạng",
    text: "Giám sát, phòng thủ và ứng cứu sự cố cho hệ thống số của doanh nghiệp và tổ chức.",
  },
  {
    icon: IconGlobe,
    title: "Hạ tầng chiến lược",
    text: "Trung tâm điều hành, hệ thống giám sát và kết nối dữ liệu bảo đảm vận hành an toàn, liên tục.",
  },
];

const TIMELINE = [
  { year: "2019", title: "Thành lập trung tâm nghiên cứu kỹ thuật đầu tiên", text: "Khởi đầu với nhóm kỹ sư nghiên cứu giải pháp quan sát và cảm biến." },
  { year: "2022", title: "Mở rộng mảng an ninh mạng và trung tâm điều hành", text: "Xây dựng trung tâm giám sát vận hành 24/7 cho hạ tầng trọng yếu." },
  { year: "2026", title: "Triển khai nền tảng đầu tư đồng hành cùng thành viên", text: "Minh bạch dòng tiền, nạp tự động và chương trình thành viên đa cấp." },
];

export default function About({ navigate }) {
  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="page">
      <header className="page-head">
        <span className="kicker">HỒ SƠ TẬP ĐOÀN</span>
        <h1>
          Tập đoàn Kỹ thuật Quốc phòng <span className="grad">AEGIS</span>
        </h1>
        <p>
          AEGIS DEFENSE tập trung vào công nghệ, kỹ thuật quốc phòng, an ninh mạng và hạ tầng chiến lược —
          đồng thời mang tới nền tảng đầu tư minh bạch cho thành viên.
        </p>
      </header>

      <div className="pillar-grid">
        {PILLARS.map((p) => {
          const Icon = p.icon;
          return (
            <article key={p.title} className="card pad pillar-card">
              <span className="feature-icon">
                <Icon size={22} />
              </span>
              <h3>{p.title}</h3>
              <p className="muted small">{p.text}</p>
            </article>
          );
        })}
      </div>

      <h2 className="section-title">Ba trụ cột triển khai</h2>
      <div className="stack">
        {[
          ["Quy trình kiểm định nhiều lớp", "Mọi hạng mục đều qua quy trình kiểm định nhiều lớp trước khi đưa vào vận hành."],
          ["Minh bạch thông tin", "Hồ sơ dự án, tiến độ và dòng tiền được công bố định kỳ cho nhà đầu tư."],
          ["Đồng hành lâu dài", "Chương trình thành viên, đội nhóm và điểm danh giúp nhà đầu tư theo dõi liên tục."],
        ].map(([title, text]) => (
          <div key={title} className="card row-card">
            <div>
              <p className="strong">{title}</p>
              <p className="muted small">{text}</p>
            </div>
            <IconBolt size={18} className="accent" />
          </div>
        ))}
      </div>

      <h2 className="section-title">Hành trình phát triển</h2>
      <div className="timeline">
        {TIMELINE.map((item) => (
          <div key={item.year} className="timeline-item card pad">
            <span className="timeline-year mono">{item.year}</span>
            <div>
              <p className="strong">{item.title}</p>
              <p className="muted small">{item.text}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="cta-band card mt-32">
        <div>
          <span className="kicker">THÀNH VIÊN</span>
          <h2>Đăng ký, nạp tiền tự động qua chuyển khoản và theo dõi số dư ngay trên nền tảng.</h2>
          <div className="cta-actions">
            <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-primary">
              Tạo tài khoản
              <IconArrowRight size={16} />
            </a>
            <a href="#/dau-tu" onClick={go("/dau-tu")} className="btn btn-ghost">
              <IconUsers size={16} />
              Xem gói đầu tư
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
