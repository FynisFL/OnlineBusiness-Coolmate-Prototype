import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Bell, CalendarDays, Check, ClipboardCheck, CreditCard,
  Package, ScanLine, ShieldCheck, Truck,
} from "lucide-react";
import {
  formatDate, modeLabels, money, packages, paymentLabels, scheduleDate,
  type CheckoutDetails, type Cycle, type Mode, type PackageKey, type Payment,
} from "./checkoutModel";
import { createResultId, type ResearchResult } from "./researchResults";

const sizes = ["S", "M", "L", "XL", "2XL"];
const shirtSizes = [...sizes, "3XL"];
const sockSizes = ["35–38", "39–42", "43–46"];
const colors = ["Trung tính", "Đen", "Trắng"];

const paymentOptions = [
  { value: "cod", icon: Truck, detail: "Mô phỏng trả tiền khi nhận gói." },
  { value: "qr", icon: ScanLine, detail: "Mô phỏng xác nhận chuyển khoản." },
  { value: "card", icon: CreditCard, detail: "Dùng thẻ mẫu có sẵn trong prototype." },
] as const;

type Step = "package" | "schedule" | "payment" | "review";
const stepLabels: Record<Step, string> = {
  package: "Chọn gói",
  schedule: "Lên lịch",
  payment: "Thanh toán",
  review: "Xác nhận",
};

const stepTitles: Record<Step, string> = {
  package: "Chọn gói và kích cỡ",
  schedule: "Lịch của bạn",
  payment: "Chọn phương thức thanh toán",
  review: "Kiểm tra trước khi đặt",
};

type CheckoutProps = {
  mode: Mode;
  initialPack: PackageKey;
  previous?: ResearchResult;
  onExit: () => void;
  onConfirm: (entry: ResearchResult) => void;
};

export function Checkout({ mode, initialPack, previous, onExit, onConfirm }: CheckoutProps) {
  const [step, setStep] = useState<Step>("package");
  const [pack, setPack] = useState(initialPack);
  const [shirtSize, setShirtSize] = useState(previous?.shirtSize && shirtSizes.includes(previous.shirtSize) ? previous.shirtSize : "L");
  const [underwearSize, setUnderwearSize] = useState(previous?.underwearSize ?? "L");
  const [sockSize, setSockSize] = useState(previous?.sockSize ?? "39–42");
  const [color, setColor] = useState(previous?.color ?? "Trung tính");
  const [cycle, setCycle] = useState<Cycle>(previous?.checkout?.cycle ?? 3);
  const [time, setTime] = useState(previous?.checkout?.time ?? "09:00");
  const [payment, setPayment] = useState<Payment | null>(null);
  const [participant, setParticipant] = useState(previous?.participant ?? "");
  const [anchor, setAnchor] = useState(() => Date.now());
  const heading = useRef<HTMLHeadingElement>(null);
  const steps: Step[] = mode === "once" ? ["package", "payment", "review"] : ["package", "schedule", "payment", "review"];
  const position = steps.indexOf(step);
  const selected = packages[pack];
  const schedule = mode === "once" ? "" : formatDate(scheduleDate(anchor, cycle));
  const scheduleLabel = mode === "reminder" ? "Ngày nhắc mua lại" : "Kỳ xem lại tiếp theo";

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    document.getElementById("checkout-top")?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step !== "review") {
      if (step === "package") setAnchor(Date.now());
      setStep(steps[position + 1]);
      return;
    }
    if (!payment) return;
    const id = createResultId();
    const checkout: CheckoutDetails = { id, createdAt: anchor, mode, pack, cycle, time, payment };
    onConfirm({
      participant: participant.trim() || `P-${id}`,
      date: new Date().toLocaleString("vi-VN"),
      mode: modeLabels[mode],
      package: selected.name,
      cycle: mode === "once" ? "Không áp dụng" : `${cycle} tháng`,
      shirtSize: selected.shirtCount ? shirtSize : "Không áp dụng",
      underwearSize, sockSize, color,
      skipped: "Không",
      confirmed: mode === "reminder" ? "Đặt nhắc mua" : "Có",
      checkout,
    });
  }

  return (
    <main id="checkout-top" className="checkout-page">
      <div className="checkout-wrap">
        <button className="text-link flow-back" type="button" onClick={() => position === 0 ? onExit() : setStep(steps[position - 1])}>
          <ArrowLeft size={17} /> {position === 0 ? "Quay lại chọn cách mua" : `Quay lại ${stepLabels[steps[position - 1]].toLowerCase()}`}
        </button>
        <ol className="flow-steps" aria-label="Tiến độ đặt gói">
          {steps.map((item, index) => (
            <li key={item} aria-current={step === item ? "step" : undefined} className={index < position ? "done" : undefined}>
              {index < position ? (
                <button type="button" onClick={() => setStep(item)}><span><Check size={14} /></span>{stepLabels[item]}</button>
              ) : <div><span>{index + 1}</span>{stepLabels[item]}</div>}
            </li>
          ))}
        </ol>
        <div className="flow-title">
          <p className="section-kicker">{modeLabels[mode]}</p>
          <h1 key={step} className="motion-step" tabIndex={-1} ref={heading}>{stepTitles[step]}</h1>
        </div>
        <div className="checkout-grid">
          <form key={step} className="flow-panel motion-step" onSubmit={submit}>
            {step === "package" && <>
              <fieldset>
                <legend>Combo Essentials</legend>
                <div className="plan-options">
                  {(Object.entries(packages) as [PackageKey, typeof selected][]).map(([key, item]) => (
                    <label className="flow-option plan-option" key={key}>
                      <input type="radio" name="pack" checked={pack === key} onChange={() => setPack(key)} />
                      <strong>{item.name}</strong>
                      <span>{item.descriptor}</span>
                      <b>{money(item.price)}</b>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="preference-grid">
                {selected.shirtCount > 0 && <SelectField label="Size áo thun" value={shirtSize} values={shirtSizes} onChange={setShirtSize} />}
                <SelectField label="Size đồ lót" value={underwearSize} values={sizes} onChange={setUnderwearSize} />
                <SelectField label="Size tất" value={sockSize} values={sockSizes} onChange={setSockSize} />
                <SelectField label="Ưu tiên màu" value={color} values={colors} onChange={setColor} />
              </div>
              <label className="flow-field"><span>Mã người tham gia <small>(tùy chọn)</small></span>
                <input value={participant} onChange={(event) => setParticipant(event.target.value)} maxLength={16} placeholder="Ví dụ P01" autoComplete="off" />
              </label>
            </>}
            {step === "schedule" && <>
              <fieldset>
                <legend>{mode === "reminder" ? "Nhắc tôi sau" : "Xem lại gói mỗi"}</legend>
                <div className="cycle-options">
                  {([3, 6] as const).map((months) => (
                    <label className="flow-option" key={months}>
                      <input type="radio" name="cycle" checked={cycle === months} onChange={() => setCycle(months)} />
                      <strong>{months} tháng</strong>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="flow-field time-field">Giờ nhắc theo giờ thiết bị
                <input type="time" value={time} onChange={(event) => setTime(event.target.value)} required />
              </label>
              <div className="flow-callout">
                <CalendarDays size={22} />
                <div><strong>{scheduleLabel}</strong><p aria-live="polite">{schedule} lúc {time || "—"}</p>
                  <small>{mode === "reminder" ? "Đến ngày này, bạn tự quyết định có mua lại hay không." : "Bạn có thể xem lại, đổi lựa chọn hoặc bỏ qua. Mỗi đơn đều cần bạn xác nhận."}</small>
                </div>
              </div>
              <p className="flow-hint">Sau khi đặt, bạn có thể xem lời nhắc mẫu và tải lịch về thiết bị.</p>
            </>}
            {step === "payment" && <>
              <fieldset>
                <legend>Phương thức mô phỏng</legend>
                <div className="payment-options">
                  {paymentOptions.map(({ value, icon: Icon, detail }) => (
                    <label key={value} className="flow-option payment-option">
                      <input type="radio" name="payment" checked={payment === value} onChange={() => setPayment(value)} required />
                      <Icon size={22} aria-hidden="true" />
                      <div><strong>{paymentLabels[value]}</strong><span>{detail}</span></div>
                    </label>
                  ))}
                </div>
              </fieldset>
              {payment && <div className="flow-callout payment-preview">
                <ShieldCheck size={21} /><div><strong>{paymentLabels[payment]}</strong>
                  <p>{payment === "cod" ? `Số tiền khi nhận hàng trong kịch bản thử: ${money(selected.price)}.`
                    : payment === "qr" ? `Số tiền chuyển khoản mô phỏng: ${money(selected.price)}. Mã giao dịch mẫu: CM-DEMO.`
                    : `Thẻ mẫu •••• 4242 · Số tiền mô phỏng: ${money(selected.price)}.`}</p>
                </div>
              </div>}
              <p className="flow-hint">Bước này dùng dữ liệu mẫu. Không nhập thông tin ngân hàng.</p>
            </>}
            {step === "review" && <>
              <dl className="review-lines">
                <div><dt>Gói và kích cỡ <button type="button" className="text-link" onClick={() => setStep("package")}>Chỉnh sửa</button></dt>
                  <dd>{selected.name} Essentials · Đồ lót {underwearSize} · Tất {sockSize}{selected.shirtCount > 0 && ` · Áo ${shirtSize}`} · {color}</dd>
                </div>
                {schedule && <div><dt>{scheduleLabel} <button type="button" className="text-link" onClick={() => setStep("schedule")}>Chỉnh lịch</button></dt>
                  <dd>{schedule} lúc {time} · {cycle} tháng</dd>
                </div>}
                {payment && <div><dt>Thanh toán mô phỏng <button type="button" className="text-link" onClick={() => setStep("payment")}>Đổi phương thức</button></dt>
                  <dd>{paymentLabels[payment]}</dd>
                </div>}
              </dl>
              <div className="mobile-review-total"><span>Tổng mô phỏng <strong>{money(selected.price)}</strong></span><span>Thu tiền thật <strong>0đ</strong></span></div>
              <div className="flow-callout"><ClipboardCheck size={21} /><div><strong>Xác nhận đơn thử</strong>
                <p>{mode === "subscription" ? "Bạn đang xác nhận gói của lượt này. Các kỳ sau cần xác nhận riêng." : "Prototype chỉ ghi nhận kết quả thử trên thiết bị này."}</p>
              </div></div>
            </>}
            <div className="flow-actions">
              <button type="submit" className="button button-dark" disabled={step === "payment" && !payment}>
                {step === "review" ? "Xác nhận đơn mô phỏng" : `Tiếp tục đến ${stepLabels[steps[position + 1]].toLowerCase()}`}
                {step === "review" ? <Check size={17} /> : <ArrowRight size={17} />}
              </button>
            </div>
          </form>

          <aside className="flow-panel flow-summary" aria-label="Tóm tắt đơn thử">
            <h2>Tóm tắt đơn thử</h2>
            <div className="flow-summary-product"><Package size={24} /><div><strong>{selected.name} Essentials</strong>
              <p>3 quần lót · 3 đôi tất{selected.shirtCount > 0 && ` · ${selected.shirtCount} áo thun`}</p></div></div>
            <dl className="flow-totals">
              <div><dt>Giá gói</dt><dd>{money(selected.price)}</dd></div>
              <div><dt>Phí giao hàng mô phỏng</dt><dd>0đ</dd></div>
              <div className="flow-total"><dt>Tổng mô phỏng</dt><dd>{money(selected.price)}</dd></div>
              <div className="actual-total"><dt>Thu tiền thật</dt><dd>0đ</dd></div>
            </dl>
            {schedule && <div className="summary-schedule"><Bell size={17} /><div><strong>{scheduleLabel}</strong><p>{schedule} lúc {time || "—"}</p></div></div>}
          </aside>
        </div>
      </div>
    </main>
  );
}

function SelectField({ label, value, values, onChange }: { label: string; value: string; values: string[]; onChange: (value: string) => void }) {
  return <label className="flow-field">{label}
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {values.map((option) => <option key={option}>{option}</option>)}
    </select>
  </label>;
}
