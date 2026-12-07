export type Mode = "once" | "reminder" | "subscription";
export type PackageKey = "basic" | "everyday" | "plus";
export type Cycle = 3 | 6;
export type Payment = "cod" | "qr" | "card";

export const packages = {
  basic: { name: "Basic", descriptor: "Đồ lót + tất", price: 369000, separate: 388000, shirtCount: 0 },
  everyday: { name: "Everyday", descriptor: "Combo đầy đủ mỗi ngày", price: 549000, separate: 577000, shirtCount: 1 },
  plus: { name: "Plus", descriptor: "Thêm áo cho tuần bận rộn", price: 719000, separate: 766000, shirtCount: 2 },
};

export const modeLabels: Record<Mode, string> = {
  once: "Mua một lần",
  reminder: "Nhắc mua lại",
  subscription: "Subscription 2.0",
};

export const paymentLabels: Record<Payment, string> = {
  cod: "Thanh toán khi nhận hàng",
  qr: "Chuyển khoản QR thử",
  card: "Thẻ thử nghiệm",
};

export type CheckoutDetails = {
  id: string;
  createdAt: number;
  mode: Mode;
  pack: PackageKey;
  cycle: Cycle;
  time: string;
  payment: Payment;
};

export function hasCheckoutDetails(value: unknown): value is CheckoutDetails {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" && /^[A-F0-9]{12}$/.test(item.id)
    && typeof item.createdAt === "number" && Number.isFinite(new Date(item.createdAt).getTime())
    && typeof item.mode === "string" && Object.hasOwn(modeLabels, item.mode)
    && typeof item.pack === "string" && Object.hasOwn(packages, item.pack)
    && typeof item.payment === "string" && Object.hasOwn(paymentLabels, item.payment)
    && (item.cycle === 3 || item.cycle === 6)
    && typeof item.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time);
}

const priceFormat = new Intl.NumberFormat("vi-VN");
const dateFormat = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
export const money = (value: number) => priceFormat.format(value) + "đ";
export const formatDate = (value: Date) => dateFormat.format(value);

export function scheduleDate(createdAt: number, cycle: Cycle, skipped = false): Date {
  const date = new Date(createdAt);
  const month = date.getMonth() + cycle * (skipped ? 2 : 1);
  const lastDay = new Date(date.getFullYear(), month + 1, 0).getDate();
  return new Date(date.getFullYear(), month, Math.min(date.getDate(), lastDay));
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSchedule(details: CheckoutDetails, skipped: boolean) {
  const date = scheduleDate(details.createdAt, details.cycle, skipped);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const start = `${date.getFullYear()}${month}${day}T${details.time.replace(":", "")}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const text = details.mode === "subscription" ? "Xem lại gói Essentials" : "Nhắc mua lại Essentials";
  const content = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Essentials Student Prototype//VI",
    "BEGIN:VEVENT", `UID:${details.id}@essentials-prototype`, `DTSTAMP:${stamp}`, `DTSTART:${start}`,
    `SUMMARY:${text} (mô phỏng)`, "BEGIN:VALARM", "TRIGGER:-PT5M", "ACTION:DISPLAY",
    `DESCRIPTION:${text}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  downloadFile("essentials-lich-nhac.ics", content, "text/calendar;charset=utf-8");
}
