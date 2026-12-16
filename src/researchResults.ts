import { formatDate, hasCheckoutDetails, paymentLabels, scheduleDate, packages, type CheckoutDetails } from "./checkoutModel";

export type ProductColors = { shirtColor?: string; underwearColor?: string; sockColor?: string };
export type Plan = ProductColors & Pick<CheckoutDetails, "pack" | "cycle"> & {
  shirtSize: string; underwearSize: string; sockSize: string; color: string;
};

export type ResearchResult = ProductColors & {
  events?: {at: string; action: string}[];
  plan?: Plan;
  cancelled?: boolean;
  previousId?: string;
  periodStart?: number;
  participant: string;
  date: string;
  mode: string;
  package: string;
  cycle: string;
  shirtSize: string;
  underwearSize: string;
  sockSize: string;
  color: string;
  skipped: string;
  confirmed: string;
  checkout?: CheckoutDetails;
};

const legacyKey = "coolmate-prototype-results";
const entryPrefix = `${legacyKey}:`;
const columns = ["participant", "date", "mode", "package", "cycle", "shirtSize", "underwearSize", "sockSize", "color", "skipped", "confirmed"] as const;
const header = ["Mã người tham gia", "Thời gian", "Cách mua", "Gói", "Chu kỳ", "Size áo", "Size đồ lót", "Size tất", "Ưu tiên màu", "Đã bỏ qua kỳ", "Trạng thái"];

export function isResearchStorageKey(key: string | null): boolean {
  return key === null || key === legacyKey || key.startsWith(entryPrefix);
}

function entryKeys(storage: Storage): string[] {
  return Object.keys(storage).filter((key) => key.startsWith(entryPrefix)).sort();
}

function parseSaved(value: string | null): unknown {
  try {
    return value === null ? null : JSON.parse(value);
  } catch {
    return null;
  }
}

function isResearchResult(value: unknown): value is ResearchResult {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return columns.every((key) => typeof record[key] === "string")
    && (record.checkout === undefined || hasCheckoutDetails(record.checkout));
}

export function readResearchResults(): ResearchResult[] {
  try {
    const storage = window.localStorage;
    const legacy = parseSaved(storage.getItem(legacyKey));
    const results = Array.isArray(legacy) ? legacy.filter(isResearchResult) : [];
    for (const key of entryKeys(storage)) {
      const entry = parseSaved(storage.getItem(key));
      if (isResearchResult(entry)) results.push(entry);
    }
    return results;
  } catch {
    return [];
  }
}

export function createResultId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function saveResearchResult(id: string, date: Date, entry: ResearchResult): boolean {
  try {
    // Each result gets its own key so simultaneous confirmations cannot overwrite a shared list.
    window.localStorage.setItem(`${entryPrefix}${date.getTime()}:${id}`, JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

export function clearResearchResults(): boolean {
  try {
    const storage = window.localStorage;
    for (const key of [...entryKeys(storage), legacyKey]) storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function createResultsCsv(results: ResearchResult[]): string {
  const csvCell = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const extraColumns = ["Mã đơn thử", "Phương thức mô phỏng", "Lịch tiếp theo", "Trạng thái gói", "Gói kỳ tới", "Chu kỳ tới", "Đơn trước", "Lịch sử thao tác"];
  const renewed = new Set(results.map(item => item.previousId));
  const rows = results.map((entry) => {
    const details = entry.checkout;
    const subscription = details?.mode === "subscription";
    const status = !subscription ? "" : entry.cancelled ? "Đã hủy" : renewed.has(details.id) ? "Đã gia hạn" : "Chờ xác nhận";
    const active = status === "Chờ xác nhận";
    const cycle = entry.plan?.cycle ?? details?.cycle;
    const schedule = details && cycle && (active || details.mode === "reminder")
      ? `${formatDate(scheduleDate(entry.periodStart ?? details.createdAt, cycle, entry.skipped === "Có"))} ${details.time}`
      : "";
    const values = columns.map((key) => entry[key]);
    return [...values, details ? `CM-${details.id}` : "", details ? paymentLabels[details.payment] : "", schedule, status,
      active && details ? packages[entry.plan?.pack ?? details.pack].name : "",
      active ? `${cycle} tháng` : "", entry.previousId ?? "", entry.events?.map(e => e.at + " · " + e.action).join(" | ") ?? ""];
  });
  return "\uFEFF" + [[...header, ...extraColumns], ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
