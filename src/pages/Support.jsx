import { useState } from "react";
import { IconArrowRight, IconHeadset, IconShield } from "../components/Icons";

const FAQ = [
  {
    q: "Nạp tiền tự động hoạt động thế nào?",
    a: "Vào mục Nạp tiền, chọn số tiền và tạo lệnh. Hệ thống hiển thị mã QR và nội dung chuyển khoản; khi nhận đủ tiền, số dư được cộng tự động, không cần chờ duyệt tay.",
  },
  {
    q: "Bao lâu thì lệnh nạp được ghi nhận?",
    a: "Hệ thống kiểm tra tự động mỗi vài giây. Sau khi ngân hàng báo có giao dịch đúng nội dung, số dư thường được cộng trong vòng vài giây đến dưới một phút.",
  },
  {
    q: "Hoa hồng đội nhóm được tính ra sao?",
    a: "Khi thành viên mới đăng ký bằng mã của bạn và mở gói đầu tiên, bạn nhận ngay 15.000₫ hoa hồng F1 cộng vào số dư khả dụng.",
  },
  {
    q: "Bao lâu thì lệnh rút được xử lý?",
    a: "Rút tiền hoạt động từ 08:00 đến 20:00 (giờ Việt Nam), tối thiểu 50.000₫, phí 3%. Bạn có thể theo dõi trạng thái ngay tại trang Rút tiền.",
  },
  {
    q: "Điểm danh có giới hạn không?",
    a: "Mỗi tài khoản được điểm danh một lần mỗi ngày. Thưởng điểm danh được cộng trực tiếp vào số dư khả dụng.",
  },
];

export default function Support({ navigate }) {
  const [open, setOpen] = useState(0);
  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="page">
      <header className="page-head">
        <span className="kicker">HỖ TRỢ 24/7</span>
        <h1>Hỗ trợ</h1>
        <p>Chúng tôi đồng hành cùng bạn trong suốt quá trình sử dụng nền tảng.</p>
      </header>

      <div className="support-grid">
        <div className="card pad support-card">
          <span className="feature-icon">
            <IconHeadset size={22} />
          </span>
          <h3>Bộ phận hỗ trợ thành viên</h3>
          <p className="muted small">
            Đội ngũ trực 24/7, phản hồi trong vòng 24 giờ cho mọi yêu cầu về nạp tiền, rút tiền và tài khoản.
          </p>
          <a href="#/tai-khoan" onClick={go("/tai-khoan")} className="btn btn-primary mt-16">
            Vào trang Tài khoản
            <IconArrowRight size={16} />
          </a>
        </div>
        <div className="card pad support-card">
          <span className="feature-icon">
            <IconShield size={22} />
          </span>
          <h3>An toàn tài khoản</h3>
          <p className="muted small">
            Không chia sẻ mật khẩu cho bất kỳ ai. Mọi lệnh nạp đều có mã đối soát riêng — chỉ chuyển khoản
            đúng nội dung hiển thị trên trang Nạp tiền.
          </p>
          <a href="#/nap-tien" onClick={go("/nap-tien")} className="btn btn-ghost mt-16">
            Xem trang nạp tiền
          </a>
        </div>
      </div>

      <h2 className="section-title">Câu hỏi thường gặp</h2>
      <div className="faq">
        {FAQ.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={item.q} className={`faq-item card${isOpen ? " is-open" : ""}`}>
              <button type="button" className="faq-q" onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen}>
                <span>{item.q}</span>
                <i>{isOpen ? "−" : "+"}</i>
              </button>
              {isOpen && <p className="faq-a muted small">{item.a}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
