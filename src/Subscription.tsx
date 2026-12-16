import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { colors, SelectField, shirtSizes, sizes, sockSizes } from "./Checkout";
import { downloadSchedule, formatDate, money, packages, paymentLabels, scheduleDate, type CheckoutDetails, type PackageKey } from "./checkoutModel";
import { createResultId, type Plan, type ResearchResult } from "./researchResults";

type Props = {
  entry: ResearchResult;
  details: CheckoutDetails;
  onSave: (entry: ResearchResult) => void;
  onRenew: (entry: ResearchResult) => void;
  onSkip: (entry: ResearchResult) => void;
};

export function Subscription({ entry, details, onSave, onRenew, onSkip }: Props) {
  const plan = entry.plan ?? {
    pack: details.pack, cycle: details.cycle,
    shirtSize: entry.shirtSize === "Không áp dụng" ? "L" : entry.shirtSize,
    underwearSize: entry.underwearSize, sockSize: entry.sockSize, color: entry.color,
  };
  const [draft, setDraft] = useState<Plan>(plan);
  const [view, setView] = useState<"edit" | "review" | "cancel" | "preview">("preview");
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

  function confirm() {
    dialog.current?.close();
    if (view === "cancel") onSave({ ...entry, cancelled: true });
    if (view === "edit") onSave({ ...entry, plan: draft });
    if (view !== "review") return;
    const now = Date.now();
    onRenew({
      ...entry, previousId: details.id, periodStart: Math.max(now, due(plan).getTime()),
      date: new Date(now).toLocaleString("vi-VN"), package: item.name, cycle: `${plan.cycle} tháng`,
      shirtSize: item.shirtCount ? plan.shirtSize : "Không áp dụng",
      underwearSize: plan.underwearSize, sockSize: plan.sockSize, color: plan.color,
      skipped: "Không", confirmed: "Có",
      checkout: { ...details, pack: plan.pack, cycle: plan.cycle, id: createResultId(), createdAt: now },
    });
  }

  if (entry.cancelled) return <section className="flow-panel" role="status">
    <h2>Đã hủy gói {item.name}</h2>
    <p>Không còn kỳ tiếp theo. Đơn đã xác nhận vẫn được lưu. Nếu đã nhập lịch, hãy xóa lời nhắc trong ứng dụng lịch.</p>
  </section>;

  const summary = <dl className="review-lines">
    <div><dt>Gói kỳ tới</dt><dd>{item.name} · {plan.cycle} tháng</dd></div>
    <div><dt>Ngày xem lại</dt><dd>{date} · {details.time}</dd></div>
    <div><dt>Kích cỡ</dt><dd>{item.shirtCount > 0 && `Áo ${plan.shirtSize} · `}Đồ lót {plan.underwearSize} · Tất {plan.sockSize}</dd></div>
    <div><dt>Màu</dt><dd>{plan.color}</dd></div>
    <div><dt>Tổng tiền dự kiến</dt><dd>{money(item.price)}</dd></div>
    <div><dt>Thanh toán</dt><dd>Chờ xác nhận</dd></div>
  </dl>;
  return <section className="flow-panel schedule-panel">
    <div className="receipt-title"><span className="receipt-icon"><CalendarDays size={22} /></span>
      <div><h2>Đơn Essentials kỳ tới</h2><p>{skipped ? `Đã bỏ qua kỳ ${formatDate(scheduleDate(start, plan.cycle))}` : "Gói định kỳ của bạn"}</p></div>
    </div>
    <div aria-live="polite">{summary}</div>
    <p className="flow-hint">Bạn sẽ không bị trừ tiền khi chưa xác nhận. Đây là đơn mô phỏng.</p>
    <div className="order-actions">
      <button className="button button-dark" onClick={() => open("review")}>Xác nhận đơn kỳ tới</button>
      <button className="button button-outline" onClick={() => open("edit")}>Đổi gói</button>
      <button className="button button-outline" onClick={() => open("edit")}>Sửa tùy chọn</button>
      <button className="button button-outline" onClick={() => onSkip(entry)}>{skipped ? "Khôi phục kỳ đã bỏ qua" : "Bỏ qua kỳ tiếp theo"}</button>
      <button className="button button-outline" onClick={() => open("cancel")}>Hủy gói</button>
    </div>
    <div className="order-actions">
      <button className="text-link" onClick={() => open("preview")}>Xem lời nhắc mẫu</button>
      <button className="text-link" onClick={() => downloadSchedule({ ...details, createdAt: start, cycle: plan.cycle }, skipped)}>Tải lịch (.ics)</button>
    </div>
    <p className="flow-hint">Nếu lịch thay đổi, hãy xóa lời nhắc cũ và nhập lại tệp .ics.</p>
    <dialog ref={dialog} className="clear-dialog flow-panel" aria-labelledby="plan-title">
      <h2 id="plan-title">{{ edit: "Chỉnh gói kỳ tới", review: "Xác nhận gia hạn", cancel: "Hủy gói định kỳ?", preview: "Đến lúc xem lại gói Essentials" }[view]}</h2>
      {view === "edit" && <>
        <div className="preference-grid">
          <label className="flow-field">Gói<select value={draft.pack} onChange={e => setDraft({...draft, pack: e.target.value as PackageKey})}>
            {Object.entries(packages).map(([key, p]) => <option key={key} value={key}>{p.name}</option>)}
          </select></label>
          <label className="flow-field">Chu kỳ<select value={draft.cycle} onChange={e => setDraft({...draft, cycle: Number(e.target.value) as 3 | 6})}>
            <option value="3">3 tháng</option><option value="6">6 tháng</option>
          </select></label>
          {packages[draft.pack].shirtCount > 0 && <SelectField label="Size áo thun" values={shirtSizes} value={draft.shirtSize} onChange={shirtSize => setDraft({...draft, shirtSize})} />}
          <SelectField label="Size đồ lót" values={sizes} value={draft.underwearSize} onChange={underwearSize => setDraft({...draft, underwearSize})} />
          <SelectField label="Size tất" values={sockSizes} value={draft.sockSize} onChange={sockSize => setDraft({...draft, sockSize})} />
          <SelectField label="Ưu tiên màu" values={colors} value={draft.color} onChange={color => setDraft({...draft, color})} />
        </div>
        <p>3 quần lót · 3 đôi tất{packages[draft.pack].shirtCount > 0 && ` · ${packages[draft.pack].shirtCount} áo thun`}</p>
        <p aria-live="polite"><strong>{money(packages[draft.pack].price)}</strong> · Xem lại ngày {formatDate(due(draft))}</p>
      </>}
      {view === "review" && <>{summary}<p>{paymentLabels[details.payment]} · Mô phỏng 0đ. Xác nhận sẽ tạo một đơn thử mới. Các kỳ sau cần xác nhận riêng.</p></>}
      {view === "preview" && <p>{date} · {details.time} — Xem lại {item.name} ({money(item.price)}), chỉnh tùy chọn hoặc bỏ qua kỳ này.</p>}
      {view === "cancel" && <p>Gói {item.name} sẽ dừng từ kỳ {date}. Các đơn đã xác nhận vẫn được giữ lại.</p>}
      <div className="order-actions">
        <button className="button button-outline" onClick={() => dialog.current?.close()}>{view === "cancel" ? "Giữ gói" : "Đóng"}</button>
        {view !== "preview" && <button className="button button-dark" onClick={confirm}>{view === "edit" ? "Lưu thay đổi" : view === "cancel" ? "Xác nhận hủy" : "Xác nhận đơn mô phỏng"}</button>}
      </div>
    </dialog>
  </section>;
}
