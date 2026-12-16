import { Subscription, type PlanPage } from "./Subscription";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bell, CalendarDays, Check, Download } from "lucide-react";
import { downloadSchedule, formatDate, modeLabels, money, packages, paymentLabels, scheduleDate } from "./checkoutModel";
import type { ResearchResult } from "./researchResults";

export function OrderDetails({
  view, onView, orders, selectedId, saved, onSelect, onSave, onRenew, onSkip, onRepeat, onExit,
}: {
  view?: PlanPage;
  onView: (id: string, page: PlanPage) => void;
  orders: ResearchResult[];
  selectedId?: string;
  saved: boolean;
  onSelect: (id: string) => void;
  onSave: (entry: ResearchResult) => void;
  onRenew: (entry: ResearchResult) => void;
  onSkip: (entry: ResearchResult) => void;
  onRepeat: (entry: ResearchResult) => void;
  onExit: () => void;
}) {
  const entry = orders.find((item) => item.checkout?.id === selectedId) ?? orders.at(-1);
  const details = entry?.checkout;
  const skipped = entry?.skipped === "Có";
  const [showPreview, setShowPreview] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    document.getElementById("checkout-top")?.scrollIntoView({ block: "start", behavior: "auto" });
  }, [details?.id, view]);
  const date = details && formatDate(scheduleDate(details.createdAt, details.cycle, skipped));
  const next = orders.find(item => item.previousId === details?.id);
  const hasSchedule = details && details.mode !== "once";
  const isSubscription = details?.mode === "subscription";

  if (view && entry && details && isSubscription) {
    const chain = [entry];
    const seen = new Set([details.id]);
    while (chain[0].previousId) {
      const parent = orders.find(o => o.checkout?.id === chain[0].previousId);
      if (!parent?.checkout || seen.has(parent.checkout.id)) break;
      seen.add(parent.checkout.id);
      chain.unshift(parent);
    }
    const history = chain.flatMap(o => o.events ?? [{at: o.date, action: "Xác nhận " + o.package}]);
    return <main id="checkout-top" className="checkout-page">
      <div className="checkout-wrap" key={view}>
        <button className="text-link flow-back" onClick={() => view === "dashboard" ? onSelect(details.id) : onView(details.id, "dashboard")}>
          <ArrowLeft size={17}/>{view === "dashboard" ? "Đơn và lịch" : "Về gói của tôi"}
        </button>
        <div className="flow-title motion-step">
          <p className="section-kicker">ESSENTIALS · CM-{details.id}</p>
          <h1 tabIndex={-1} ref={title}>{next || entry.cancelled ? "Gói định kỳ của tôi" : {dashboard: "Gói định kỳ của tôi", renew: "Xác nhận gia hạn", preview: "Xem trước ngày gia hạn"}[view]}</h1>
          {!saved && <p role="status">Chỉ lưu trong lượt mở này. Hãy tải CSV trước khi đóng trang.</p>}
        </div>
        <div className="checkout-grid motion-step">
          {next?.checkout ? <section className="flow-panel"><h2>Đã gia hạn</h2>
            <button className="text-link" onClick={() => onView(next.checkout!.id,"dashboard")}>Mở kỳ mới</button></section>
            : <Subscription key={details.id} page={view} go={page => onView(details.id, page)} entry={entry} details={details} onSave={onSave} onRenew={onRenew} onSkip={onSkip} />}
          <aside className="flow-panel flow-summary">
            {entry.previousId && !entry.cancelled && !next && view === "dashboard" && <p className="plan-status done">Gia hạn thành công</p>}
            <h2>Lịch sử gói</h2>
            <ol className="plan-history">{history.map((event,i) => <li key={i}><time>{event.at}</time>{event.action}</li>)}</ol>
            <button className="text-link" onClick={() => onSelect(details.id)}>Xem biên nhận</button>
          </aside>
        </div>
      </div>
    </main>;
  }

  return (
    <main id="checkout-top" className="checkout-page">
      <div className="checkout-wrap">
        <button type="button" className="text-link flow-back" onClick={onExit}><ArrowLeft size={17} /> Về trang chọn gói</button>
        <div className="flow-title">
          <p className="section-kicker">ĐƠN VÀ LỊCH CỦA TÔI</p>
          <h1 ref={title} tabIndex={-1}>{details ? "Chi tiết đơn mô phỏng" : "Chưa có đơn mô phỏng"}</h1>
        </div>
        {entry && details && (
          <div className="checkout-grid">
            <div className="order-stack">
              <section key={details.id} className="flow-panel receipt-panel motion-step">
                <div className="receipt-title"><span className="receipt-icon"><Check size={23} /></span><div>
                  <h2>{entry.previousId ? "Gia hạn thành công" : "Đã xác nhận đơn thử"}</h2><p>CM-{details.id} · {modeLabels[details.mode]}</p>
                </div></div>
                <dl className="review-lines">
                  <div><dt>Gói đã chọn</dt><dd>{entry.package} Essentials · {money(packages[details.pack].price)}</dd></div>
                  <div><dt>Màu đã chọn</dt><dd>{entry.color}</dd></div>
                  <div><dt>Trạng thái thanh toán</dt><dd><span className="plan-status done">Đã xác nhận · Mô phỏng</span></dd></div>
                  <div><dt>Phương thức mô phỏng</dt><dd>{paymentLabels[details.payment]}</dd></div>
                  <div><dt>Thu tiền thật</dt><dd>0đ</dd></div>
                </dl>
                {!saved && <p className="flow-hint" role="status">Kết quả chỉ có trong lượt mở này. Hãy tải CSV trước khi đóng trang.</p>}
              </section>
              {isSubscription && <section className="flow-panel schedule-panel">
                <h2>Gói định kỳ của tôi</h2>
                <span className={`plan-status ${entry.cancelled ? "off" : next ? "done" : "wait"}`}>{entry.cancelled ? "Đã hủy gói " + (entry.plan ? packages[entry.plan.pack].name : entry.package) : next ? "Đã gia hạn" : "Chờ xác nhận kỳ tới"}</span>
                <div className="order-actions">
                  <button className="button button-dark" onClick={() => onView(next?.checkout?.id ?? details.id, "dashboard")}>{next ? "Xem kỳ kế tiếp" : entry.cancelled ? "Xem lịch sử gói" : "Quản lý gói"}<ArrowRight size={16}/></button>
                </div>
              </section>}
              {hasSchedule && !isSubscription && <section className="flow-panel schedule-panel">
                <div className="receipt-title"><span className="receipt-icon"><CalendarDays size={22} /></span><div>
                  <h2>Lịch nhắc mua lại</h2><p>Chu kỳ đã chọn · {details.cycle} tháng</p>
                </div></div>
                <div className="flow-callout" aria-live="polite">
                  <Bell size={22} /><div><strong>{skipped ? "Lịch kế tiếp sau khi bỏ qua" : "Lịch tiếp theo"}</strong>
                    <p>{date} lúc {details.time}</p>
                    <small>Đến lịch này, bạn tự quyết định có đặt thêm hay không.</small>
                  </div>
                </div>
                <div className="order-actions">
                  <button type="button" className="button button-outline" aria-expanded={showPreview} aria-controls="reminder-preview" onClick={() => setShowPreview(!showPreview)}>
                    <Bell size={16} /> {showPreview ? "Ẩn lời nhắc mẫu" : "Xem lời nhắc mẫu"}
                  </button>
                  <button type="button" className="button button-outline" onClick={() => downloadSchedule(details, skipped)}>
                    <Download size={16} /> Tải lịch (.ics)
                  </button>
                </div>
                <div id="reminder-preview" hidden={!showPreview} className="reminder-preview motion-step">
                  <p>{date} · {details.time}</p>
                  <strong>Bạn có muốn mua lại gói Essentials?</strong>
                  <p>Xem lại gói {entry.package}, chỉnh kích cỡ hoặc bắt đầu một đơn thử mới khi bạn cần.</p>
                </div>
                <p className="flow-hint">Để nhận nhắc trên thiết bị, nhập tệp .ics vào ứng dụng lịch. Nếu đổi lịch ở đây, hãy tải lại tệp.</p>
              </section>}
              <div className="order-actions">
                {!isSubscription && <button type="button" className="button button-dark" onClick={() => onRepeat(entry)}>
                  Thử mua lại gói này <ArrowRight size={17} />
                </button>}
                <button type="button" className="button button-outline" onClick={onExit}>Bắt đầu lượt thử mới</button>
              </div>
            </div>
            <aside className="flow-panel flow-summary" aria-label="Các đơn trên trình duyệt">
              <h2>Các đơn trên trình duyệt</h2>
              <ul className="order-list">
                {[...orders].reverse().map((item) => {
                  const order = item.checkout;
                  if (!order) return null;
                  return <li key={order.id}><button type="button" aria-pressed={order.id === details.id} onClick={() => { setShowPreview(false); onSelect(order.id); }}>
                    <strong>{item.package} Essentials</strong><span>CM-{order.id} · {item.mode}</span>
                  </button></li>;
                })}
              </ul>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
