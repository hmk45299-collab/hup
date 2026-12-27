export function money(value) {
  return `${Math.round(Number(value) || 0).toLocaleString("vi-VN")} ₫`;
}

export function shortMoney(value) {
  return `${Math.round(Number(value) || 0).toLocaleString("vi-VN")}`;
}

export function dateTime(value) {
  if (!value) return "—";
  const d = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function dayKeyOffset(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayKey() {
  return dayKeyOffset(0);
}

export function clampText(text, length = 160) {
  if (!text) return "";
  return text.length > length ? `${text.slice(0, length)}…` : text;
}
