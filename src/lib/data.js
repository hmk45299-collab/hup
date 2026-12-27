// Du lieu nghiep vu — khop voi may chu (pb_hooks tren backend).

export const PLANS = [
  {
    id: "sv-11",
    image: "/generated/plan-11.jpg",
    name: "Gói Khởi Đầu",
    amount: 50000,
    dailyPercent: 17,
    days: 15,
    tag: "Dễ bắt đầu",
    summary: "Gói nhỏ nhất, phù hợp thành viên mới muốn trải nghiệm quy trình đầu tư.",
    features: ["Chỉ từ 50.000₫", "Lợi nhuận 17%/ngày", "Thời hạn 15 ngày", "Rút lợi nhuận linh hoạt"],
  },
  {
    id: "sv-12",
    image: "/generated/plan-12.jpg",
    name: "Gói Tăng Tốc",
    amount: 200000,
    dailyPercent: 17.5,
    days: 20,
    tag: "Phổ biến",
    highlight: true,
    summary: "Dành cho thành viên đã quen nền tảng, tối ưu dòng tiền theo tuần.",
    features: ["Lợi nhuận 17,5%/ngày", "Thời hạn 20 ngày", "Hoa hồng đội nhóm", "Ưu tiên duyệt lệnh rút"],
  },
  {
    id: "sv-13",
    image: "/generated/plan-13.jpg",
    name: "Gói Chuyên Nghiệp",
    amount: 500000,
    dailyPercent: 18,
    days: 25,
    summary: "Gói dành cho nhà đầu tư cá nhân chuyên nghiệp, hạn mức ổn định mỗi kỳ.",
    features: ["Lợi nhuận 18%/ngày", "Thời hạn 25 ngày", "Báo cáo lợi nhuận theo ngày", "Ưu tiên thông báo dự án mới"],
  },
  {
    id: "sv-14",
    image: "/generated/plan-14.jpg",
    name: "Gói Chiến Lược",
    amount: 2000000,
    dailyPercent: 18.5,
    days: 30,
    tag: "Cao cấp",
    summary: "Đồng hành dài hạn cùng các dự án hạ tầng trọng điểm của tập đoàn.",
    features: ["Lợi nhuận 18,5%/ngày", "Thời hạn 30 ngày", "Quản lý tài khoản riêng", "Thưởng nhiệm vụ đội nhóm"],
  },
  {
    id: "sv-15",
    image: "/generated/plan-15.jpg",
    name: "Gói VIP Doanh Nghiệp",
    amount: 10000000,
    dailyPercent: 19,
    days: 45,
    summary: "Gói giới hạn số lượng mỗi kỳ, dành cho nhà đầu tư tổ chức và VIP.",
    features: ["Lợi nhuận 19%/ngày", "Thời hạn 45 ngày", "Hoa hồng F1 cao nhất", "Chuyên viên theo sát 24/7"],
  },
];

export const BANKS = [
  { code: "MSB", name: "Ngân hàng TMCP Hàng Hải (MSB)", accountNumber: "9686688880153261", accountHolder: "TIENG TAY NHO CHA", memoPrefix: "chuyenkhoan" },
  { code: "MSB", name: "Ngân hàng TMCP Hàng Hải (MSB)", accountNumber: "9686688880153480", accountHolder: "MO XUM XUE", memoPrefix: "ck" },
  { code: "MSB", name: "Ngân hàng TMCP Hàng Hải (MSB)", accountNumber: "9686688880135532", accountHolder: "CHO DANG CAO BO", memoPrefix: "chuyentien" },
  { code: "MSB", name: "Ngân hàng TMCP Hàng Hải (MSB)", accountNumber: "9686688887490002581", accountHolder: "CHO CAO VUNG TAY", memoPrefix: "thanhtoan" },
  { code: "MSB", name: "Ngân hàng TMCP Hàng Hải (MSB)", accountNumber: "9686688887490015795", accountHolder: "DO CAO BO TRANG", memoPrefix: "naptien" },
];

export function bankOf(orderCode) {
  let sum = 0;
  for (let i = 0; i < orderCode.length; i += 1) {
    sum = (sum + orderCode.charCodeAt(i) * (i + 1)) % 9973;
  }
  return BANKS[sum % BANKS.length];
}

export function qrUrl(amount, code, bank) {
  return `https://img.vietqr.io/image/${bank.code}-${bank.accountNumber}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(code)}&accountName=${encodeURIComponent(bank.accountHolder)}`;
}

export const DEPOSIT_TTL_MINUTES = 15;

export const DEPOSIT_MIN = 100000;
export const DEPOSIT_AMOUNTS = [100000, 200000, 500000, 1000000, 2000000, 5000000];

export const WITHDRAW_MIN = 50000;
export const WITHDRAW_FEE_RATE = 0.03;
export const WITHDRAW_OPEN_HOUR = 8;
export const WITHDRAW_CLOSE_HOUR = 20;

export const CHECKIN_REWARD = 5000;
export const WELCOME_BONUS = 20000;
export const F1_COMMISSION = 15000;

export function makeOrderCode() {
  const prefixes = ["chuyenkhoan", "chuyentien", "ck", "thanhtoan", "naptien", "tratien", "tienhang", "guittien", "ckn", "chuyen"];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const stamp = Date.now().toString(36).slice(-5);
  let tail = "";
  for (let i = 0; i < 4; i += 1) tail += "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)];
  return `${prefix}${stamp}${tail}`;
}

export const MISSIONS = [
  { id: "first-invest", title: "Mở gói đầu tiên", desc: "Mở bất kỳ gói đầu tư nào trên nền tảng.", reward: 30000, target: 1, kind: "purchases" },
  { id: "checkin-7", title: "Điểm danh 7 ngày liên tiếp", desc: "Chuỗi điểm danh không ngắt quãng trong 7 ngày.", reward: 20000, target: 7, kind: "streak" },
  { id: "checkin-30", title: "Điểm danh 30 ngày", desc: "Duy trì thói quen điểm danh đủ 30 ngày.", reward: 150000, target: 30, kind: "streak" },
  { id: "f1-3", title: "Mời 3 người bạn", desc: "3 thành viên F1 đăng ký bằng mã giới thiệu của bạn và đã mở gói.", reward: 50000, target: 3, kind: "f1" },
  { id: "f1-10", title: "Xây đội 10 người", desc: "Đạt 10 thành viên F1 đã mở gói.", reward: 200000, target: 10, kind: "f1" },
  { id: "f1-30", title: "Đội nhóm 30 người", desc: "Đạt 30 thành viên F1 đã mở gói.", reward: 500000, target: 30, kind: "f1" },
];

export const TX_LABELS = {
  deposit: "Nạp tiền",
  withdraw: "Rút tiền",
  invest: "Đầu tư",
  checkin: "Điểm danh",
  bonus: "Quà chào mừng",
  mission: "Thưởng nhiệm vụ",
  commission: "Hoa hồng",
};
