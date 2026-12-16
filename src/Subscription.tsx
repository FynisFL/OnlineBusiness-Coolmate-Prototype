import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Preferences, colorSummary } from "./Preferences";
import { downloadSchedule, formatDate, money, packages, paymentLabels, scheduleDate, type CheckoutDetails, type PackageKey } from "./checkoutModel";
import { createResultId, type Plan, type ResearchResult } from "./researchResults";

export type PlanPage = "dashboard" | "renew" | "preview";
type Props = {
  page: PlanPage;
  go: (page: PlanPage) => void;
  entry: ResearchResult;
  details: CheckoutDetails;
  onSave: (entry: ResearchResult) => void;
  onRenew: (entry: ResearchResult) => void;
  onSkip: (entry: ResearchResult) => void;
};

export function Subscription({ page, go, entry, details, onSave, onRenew, onSkip }: Props) {
  const plan = entry.plan ?? {
    pack: details.pack, cycle: details.cycle,
    shirtSize: entry.shirtSize === "Không áp dụng" ? "L" : entry.shirtSize,
    underwearSize: entry.underwearSize, sockSize: entry.sockSize, color: entry.sockColor ? "Trung tính" : entry.color,
    shirtColor: entry.shirtColor, underwearColor: entry.underwearColor, sockColor: entry.sockColor,
  };
  const [draft, setDraft] = useState<Plan>(plan);
  const [view, setView] = useState<"edit" | "package" | "cancel" | "preview">("preview");
  const dialog = useRef<HTMLDialogElement>(null);
  const skipped = entry.skipped === "Có";
  const start = entry.periodStart ?? details.createdAt;
  const due = (p: Plan) => scheduleDate(start, p.cycle, skipped);
  const item = packages[plan.pack];
  const date = formatDate(due(plan));

  function open(action: typeof view) {
    setView(action);
    setDraft(plan);
    dialog.current?.showModal();
  }

  function log(action: string) {
    return [...(entry.events ?? [{at: entry.date, action: "Đăng ký " + entry.package}]), {at: new Date().toLocaleString("vi-VN"), action}];
  }

  function confirm() {
    dialog.current?.close();
    if (view === "cancel") onSave({ ...entry, cancelled: true, events: log("Hủy gói " + item.name) });
    if (view === "edit" || view === "package") {
      const choice = packages[draft.pack];
      const action = view === "package"
        ? `Chọn gói ${choice.name} · ${money(choice.price)}`
        : `Sửa tùy chọn · ${[choice.shirtCount && draft.shirtSize, draft.underwearSize, draft.sockSize].filter(Boolean).join(" / ")} · ${colorSummary(draft)}`;
      onSave({ ...entry, plan: draft, events: log(action + " · " + draft.cycle + " tháng") });
    }
  }

  function renew() {
    const now = Date.now();
    onRenew({
      ...entry, events: [{at: new Date(now).toLocaleString("vi-VN"), action: "Gia hạn " + item.name + " · " + date}],
      shirtColor: plan.shirtColor ?? plan.color, underwearColor: plan.underwearColor ?? plan.color, sockColor: plan.sockColor ?? plan.color,
      previousId: details.id, periodStart: Math.max(now, due(plan).getTime()),
      date: new Date(now).toLocaleString("vi-VN"), package: item.name, cycle: `${plan.cycle} tháng`,
      shirtSize: item.shirtCount ? plan.shirtSize : "Không áp dụng",
      underwearSize: plan.underwearSize, sockSize: plan.sockSize, color: colorSummary(plan),
      skipped: "Không", confirmed: "Có",
      checkout: { ...details, pack: plan.pack, cycle: plan.cycle, id: createResultId(), createdAt: now },
    });
  }

  if (entry.cancelled) return <section className="flow-panel" role="status">
    <span className="plan-status off">Đã hủy</span><h2>Đã hủy gói {item.name}</h2>
    <p>Không còn kỳ tiếp theo. Đơn đã xác nhận vẫn được lưu. Nếu đã nhập lịch, hãy xóa lời nhắc trong ứng dụng lịch.</p>
  </section>;

  const summary = <dl className="review-lines">
    <div><dt>Gói kỳ tới</dt><dd>{item.name} · {plan.cycle} tháng</dd></div>
    <div><dt>Ngày xem lại</dt><dd>{date} · {details.time}</dd></div>
    <div><dt>Kích cỡ</dt><dd>{item.shirtCount > 0 && `Áo ${plan.shirtSize} · `}Đồ lót {plan.underwearSize} · Tất {plan.sockSize}</dd></div>
    <div><dt>Màu</dt><dd>{colorSummary(plan)}</dd></div>
    <div><dt>Tổng tiền dự kiến</dt><dd>{money(item.price)}</dd></div>
    <div><dt>Trạng thái thanh toán</dt><dd><span className="plan-status wait">Chờ xác nhận</span></dd></div>
  </dl>;
  const notice = <p className="flow-hint">Bạn sẽ không bị trừ tiền khi chưa xác nhận. Đây là đơn mô phỏng.</p>;
  if (page !== "dashboard") return <section className="flow-panel schedule-panel motion-step">
    {page === "preview" ? <div className="flow-callout"><CalendarDays size={22}/><div><strong>Giả lập ngày {date} · {details.time}</strong>
      <p>Đã đến kỳ xem lại gói {item.name}. Bạn có thể xác nhận hoặc quay lại quản lý gói để chỉnh sửa, bỏ qua hay hủy.</p></div></div>
      : <p>{paymentLabels[details.payment]} · Thu tiền thật 0đ. Mỗi kỳ sau cần xác nhận riêng.</p>}
    {summary}
    {notice}
    <div className="order-actions">
      {page === "preview" ? <button className="button button-dark" onClick={() => go("renew")}>Xem lại đơn kỳ tới</button>
        : <button className="button button-dark" onClick={renew}>Xác nhận đơn mô phỏng</button>}
      <button className="button button-outline" onClick={() => go("dashboard")}>Quản lý gói</button>
    </div>
  </section>;
  return <section className="flow-panel schedule-panel">
    <div className="receipt-title"><span className="receipt-icon"><CalendarDays size={22} /></span>
      <div><h2>Đơn Essentials kỳ tới</h2><p>{skipped ? `Đã bỏ qua kỳ ${formatDate(scheduleDate(start, plan.cycle))}` : "Gói định kỳ của bạn"}</p></div>
    </div>
    <div aria-live="polite">{summary}</div>
    {notice}
    <div className="order-actions">
      <button className="button button-dark" onClick={() => go("renew")}>Xác nhận đơn kỳ tới</button>
      <button className="button button-outline" onClick={() => open("package")}>Đổi gói</button>
      <button className="button button-outline" onClick={() => open("edit")}>Sửa tùy chọn</button>
      <button className="button button-outline" onClick={() => onSkip({...entry, skipped: skipped ? "Không" : "Có", events: log((skipped ? "Khôi phục kỳ " : "Bỏ qua kỳ ") + formatDate(scheduleDate(start, plan.cycle)))})}>{skipped ? "Khôi phục kỳ đã bỏ qua" : "Bỏ qua kỳ tiếp theo"}</button>
      <button className="button button-outline" onClick={() => open("cancel")}>Hủy gói</button>
    </div>
    <div className="order-actions">
      <button className="text-link" onClick={() => go("preview")}>Mô phỏng ngày gia hạn</button>
      <button className="text-link" onClick={() => open("preview")}>Xem lời nhắc mẫu</button>
      <button className="text-link" onClick={() => downloadSchedule({ ...details, createdAt: start, cycle: plan.cycle }, skipped)}>Tải lịch (.ics)</button>
    </div>
    <p className="flow-hint">Nếu lịch thay đổi, hãy xóa lời nhắc cũ và nhập lại tệp .ics.</p>
    <dialog ref={dialog} className="clear-dialog flow-panel" aria-labelledby="plan-title">
      <h2 id="plan-title">{{ edit: "Sửa tùy chọn", package: "Đổi gói kỳ tới", cancel: "Hủy gói định kỳ?", preview: "Đến lúc xem lại gói Essentials" }[view]}</h2>
      {(view === "edit" || view === "package") && <>
        <div className="preference-grid">
          {view === "package" && <label className="flow-field">Gói<select value={draft.pack} onChange={e => setDraft({...draft, pack: e.target.value as PackageKey})}>
            {Object.entries(packages).map(([key, p]) => <option key={key} value={key}>{p.name}</option>)}
          </select></label>}
          <label className="flow-field">Chu kỳ<select value={draft.cycle} onChange={e => setDraft({...draft, cycle: Number(e.target.value) as 3 | 6})}>
            <option value="3">3 tháng</option><option value="6">6 tháng</option>
          </select></label>
        </div>
        {view === "edit" && <Preferences plan={draft} change={patch => setDraft({...draft, ...patch})} />}
        <p>3 quần lót · 3 đôi tất{packages[draft.pack].shirtCount > 0 && ` · ${packages[draft.pack].shirtCount} áo thun`}</p>
        <p aria-live="polite"><strong>{money(packages[draft.pack].price)}</strong> · Xem lại ngày {formatDate(due(draft))}</p>
      </>}
      {view === "preview" && <p>{date} · {details.time} — Xem lại {item.name} ({money(item.price)}), chỉnh tùy chọn hoặc bỏ qua kỳ này.</p>}
      {view === "cancel" && <p>Gói {item.name} sẽ dừng từ kỳ {date}. Các đơn đã xác nhận vẫn được giữ lại.</p>}
      <div className="order-actions">
        <button className="button button-outline" onClick={() => dialog.current?.close()}>{view === "cancel" ? "Giữ gói" : "Đóng"}</button>
        {view !== "preview" && <button className="button button-dark" onClick={confirm}>{view === "cancel" ? "Xác nhận hủy" : "Lưu thay đổi"}</button>}
      </div>
    </dialog>
  </section>;
}
