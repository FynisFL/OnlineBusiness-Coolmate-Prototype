import { useEffect, useState } from "react";
import { m } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  Heart,
  Info,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  SkipForward,
  Sparkles,
  X,
} from "lucide-react";
import {
  clearResearchResults,
  createResultId,
  createResultsCsv,
  isResearchStorageKey,
  readResearchResults,
  saveResearchResult,
  type ResearchResult,
} from "./researchResults";

type Mode = "once" | "reminder" | "subscription";
type PackageKey = "basic" | "everyday" | "plus";
type View = "choose" | "review" | "success";
type CompletedChoice = {
  mode: Mode;
  pack: PackageKey;
  skipped: boolean;
  saved: boolean;
};

const packages: Record<PackageKey, {
  name: string;
  descriptor: string;
  price: number;
  separate: number;
  shirtCount: number;
}> = {
  basic: { name: "Basic", descriptor: "Đồ lót + tất", price: 369000, separate: 388000, shirtCount: 0 },
  everyday: { name: "Everyday", descriptor: "Combo đầy đủ mỗi ngày", price: 549000, separate: 577000, shirtCount: 1 },
  plus: { name: "Plus", descriptor: "Thêm áo cho tuần bận rộn", price: 719000, separate: 766000, shirtCount: 2 },
};

const modeLabels: Record<Mode, string> = {
  once: "Mua một lần",
  reminder: "Nhắc mua lại",
  subscription: "Subscription 2.0",
};

const priceFormat = new Intl.NumberFormat("vi-VN");
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const money = (value: number) => priceFormat.format(value) + "đ";

function addMonths(date: Date, months: number): Date {
  const month = date.getMonth() + months;
  const lastDay = new Date(date.getFullYear(), month + 1, 0).getDate();
  return new Date(date.getFullYear(), month, Math.min(date.getDate(), lastDay));
}

function App() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [pack, setPack] = useState<PackageKey>("everyday");
  const [cycle, setCycle] = useState<3 | 6>(3);
  const [shirtSize, setShirtSize] = useState("L");
  const [underwearSize, setUnderwearSize] = useState("L");
  const [sockSize, setSockSize] = useState("39–42");
  const [color, setColor] = useState("Trung tính");
  const [view, setView] = useState<View>("choose");
  const [skipped, setSkipped] = useState(false);
  const [participant, setParticipant] = useState("");
  const [storedResults, setStoredResults] = useState(readResearchResults);
  const [temporaryResults, setTemporaryResults] = useState<ResearchResult[]>([]);
  const [completed, setCompleted] = useState<CompletedChoice | null>(null);
  const [reviewStartedAt, setReviewStartedAt] = useState(() => new Date());
  const resultCount = storedResults.length + temporaryResults.length;
  const [toast, setToast] = useState("");
  const selected = packages[pack];

  useEffect(() => {
    const syncResults = (event: StorageEvent) => {
      if (isResearchStorageKey(event.key)) setStoredResults(readResearchResults());
    };
    window.addEventListener("storage", syncResults);
    return () => window.removeEventListener("storage", syncResults);
  }, []);

  useEffect(() => {
    if (view === "choose") return;
    const heading = document.getElementById("flow-heading");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }, [view]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const cycleText = cycle === 3 ? "3 tháng" : "6 tháng";
  const reviewDate = dateFormat.format(addMonths(reviewStartedAt, skipped ? 2 * cycle : cycle));

  const chooseMode = (newMode: Mode) => {
    setMode(newMode);
    setView("choose");
    setSkipped(false);
  };

  const startReview = () => {
    setReviewStartedAt(new Date());
    setView("review");
  };

  const skipCycle = () => {
    setSkipped(true);
    setToast("Đã bỏ qua kỳ này. Prototype không thu tiền.");
  };

  const restoreCycle = () => {
    setSkipped(false);
    setToast("Đã khôi phục kỳ giao mô phỏng.");
  };

  const confirmChoice = () => {
    if (!mode) return;
    const id = createResultId();
    const date = new Date();
    const entry: ResearchResult = {
      participant: participant.trim() || `P-${id}`,
      date: date.toLocaleString("vi-VN"),
      mode: modeLabels[mode],
      package: selected.name,
      cycle: mode === "once" ? "Không áp dụng" : cycleText,
      shirtSize: selected.shirtCount ? shirtSize : "Không áp dụng",
      underwearSize,
      sockSize,
      color,
      skipped: skipped ? "Có" : "Không",
      confirmed: mode === "reminder" ? "Đặt nhắc mua" : "Có",
    };
    const saved = saveResearchResult(id, date, entry);
    if (saved) setStoredResults(readResearchResults());
    else setTemporaryResults((current) => [...current, entry]);
    setCompleted({ mode, pack, skipped, saved });
    setView("success");
    setToast(saved ? "Đã lưu kết quả mô phỏng." : "Kết quả chỉ có trong lượt mở này. Hãy tải CSV trước khi đóng trang.");
  };

  const exportResults = () => {
    const results = [...readResearchResults(), ...temporaryResults];
    if (!results.length) {
      setToast("Chưa có lựa chọn nào được lưu.");
      return;
    }
    const blob = new Blob([createResultsCsv(results)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "coolmate-prototype-research.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const resetFlow = () => {
    setView("choose");
    setSkipped(false);
    setMode(null);
    setParticipant("");
    setPack("everyday");
    setCycle(3);
    setShirtSize("L");
    setUnderwearSize("L");
    setSockSize("39–42");
    setColor("Trung tính");
    setCompleted(null);
    setToast("Đã sẵn sàng cho lượt trải nghiệm tiếp theo.");
    document.getElementById("experience")?.scrollIntoView({ block: "start" });
  };

  const clearResults = () => {
    setTemporaryResults([]);
    const cleared = clearResearchResults();
    setStoredResults(readResearchResults());
    setToast(cleared ? "Đã xóa dữ liệu thử nghiệm trên trình duyệt này." : "Trình duyệt không cho phép xóa dữ liệu đã lưu.");
  };

  return (
    <div className="site-shell">
      <div className="prototype-ribbon">
        <span className="ribbon-dot" />
        Bản mô phỏng nghiên cứu · Không nhận đơn hàng hoặc thanh toán thật
        <button className="export-link" onClick={exportResults}>
          <Download size={14} /> Tải kết quả thử ({resultCount})
        </button>
      </div>

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Coolmate Essentials">
          <span className="brand-mark">+</span><span>coolmate</span><span className="brand-divider" /><span className="brand-sub">ESSENTIALS</span>
        </a>
        <nav className="desktop-nav" aria-label="Điều hướng chính">
          <a href="#how-it-works">Cách hoạt động</a>
          <a href="#packages">Các gói</a>
          <a href="#experience">Trải nghiệm</a>
        </nav>
        <button className="button button-dark nav-cta" onClick={() => document.getElementById("experience")?.scrollIntoView()}>
          Thử prototype <ArrowRight size={16} />
        </button>
      </header>

      <main id="top">
        <section className="hero section-wrap">
          <m.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
            <div className="eyebrow"><Sparkles size={14} /> ESSENTIALS, ON YOUR TERMS</div>
            <h1>Đồ thiết yếu.<br /><span>Đúng lúc bạn cần.</span></h1>
            <p className="hero-intro">Chọn gói đồ mặc hằng ngày theo cách của bạn. Mua một lần, được nhắc khi cần, hoặc chủ động xác nhận từng kỳ.</p>
            <div className="hero-actions">
              <button className="button button-dark" onClick={() => document.getElementById("experience")?.scrollIntoView()}>Chọn cách mua <ArrowRight size={16} /></button>
              <a className="text-link" href="#how-it-works">Tìm hiểu thêm <ArrowDown size={15} /></a>
            </div>
            <div className="hero-trust"><span><Check size={14} /> Không tự động trừ tiền</span><span><Check size={14} /> Linh hoạt bỏ qua kỳ</span></div>
          </m.div>
          <m.div className="hero-art" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.65, delay: 0.1 }}>
            <div className="hero-photo-back" />
            <div className="hero-photo-main"><img src="./images/cotton-tee.jpg" alt="Áo thun Cotton 220GSM Coolmate" fetchPriority="high" /></div>
            <div className="hero-product product-underwear"><img src="./images/underwear.jpg" alt="Quần lót Cotton Compact" /><span>COTTON COMPACT</span></div>
            <div className="hero-product product-socks"><img src="./images/socks.jpg" alt="Tất Active Coolmate" /><span>ACTIVE SOCKS</span></div>
            <div className="hero-note"><span className="note-icon"><Heart size={16} /></span><span><strong>Đồ cơ bản,</strong><br />ít phải nhớ.</span></div>
            <div className="hero-count"><span>01</span><i /> BỘ SƯU TẬP ESSENTIALS</div>
          </m.div>
        </section>

        <section className="value-strip" id="how-it-works">
          <div className="section-wrap value-grid">
            <div className="value-heading"><span className="section-kicker">MUA THEO CÁCH CỦA BẠN</span><h2>Tiện hơn, nhưng<br />vẫn trong tầm kiểm soát.</h2></div>
            <div className="value-item"><span className="value-icon"><Clock3 size={20} /></span><div><strong>Không cần nhớ</strong><p>Lưu lựa chọn để lần sau đỡ chọn lại.</p></div></div>
            <div className="value-item"><span className="value-icon"><SkipForward size={20} /></span><div><strong>Không bị bó buộc</strong><p>Bỏ qua hoặc chỉnh gói trước mỗi kỳ.</p></div></div>
            <div className="value-item"><span className="value-icon"><ShoppingBag size={20} /></span><div><strong>Bạn quyết định</strong><p>Chỉ xác nhận khi muốn đặt hàng.</p></div></div>
          </div>
        </section>

        <section className="packages-section section-wrap" id="packages">
          <div className="section-heading">
            <div><span className="section-kicker">GÓI DÙNG THỬ</span><h2>Chọn đủ dùng, không chọn dư.</h2></div>
            <p>Các mức giá dưới đây là giá đề xuất để nhóm thử nghiệm. Không phải ưu đãi hoặc giá bán chính thức.</p>
          </div>
          <div className="package-grid">
            {(Object.entries(packages) as [PackageKey, typeof packages[PackageKey]][]).map(([key, item]) => (
              <button key={key} className={`package-card ${pack === key ? "selected" : ""}`} onClick={() => setPack(key)} aria-pressed={pack === key}>
                <div className="package-top"><span>{item.name}</span><span className="radio-mark">{pack === key && <Check size={14} />}</span></div>
                <div className="package-image-row">
                  <div className="mini-product"><img src="./images/underwear.jpg" alt="" loading="lazy" decoding="async" /></div>
                  <div className="mini-product"><img src="./images/socks.jpg" alt="" loading="lazy" decoding="async" /></div>
                  {item.shirtCount > 0 && <div className="mini-product"><img src="./images/cotton-tee.jpg" alt="" loading="lazy" decoding="async" /></div>}
                </div>
                <p className="package-desc">{item.descriptor}</p>
                <div className="package-includes">3 quần lót · 3 đôi tất{item.shirtCount > 0 && ` · ${item.shirtCount} áo thun`}</div>
                <div className="package-price"><strong>{money(item.price)}</strong><del>{money(item.separate)}</del></div>
                <div className="package-saving">Tiết kiệm {money(item.separate - item.price)} so với giá lẻ tham chiếu</div>
              </button>
            ))}
          </div>
          <p className="package-footnote"><Info size={14} /> Giá combo đề xuất; mức tiết kiệm chưa bao gồm phí vận chuyển và khuyến mãi khác.</p>
        </section>

        <section className="experience-section" id="experience">
          <div className="section-wrap experience-wrap">
            <div className="experience-heading">
              <div><span className="section-kicker">BẠN MUỐN MUA THẾ NÀO?</span><h2>Hãy thử một lựa chọn.</h2></div>
              <p>Chọn cách mua rồi hoàn thành các bước bên dưới. Nhóm có thể quan sát cách bạn ra quyết định.</p>
            </div>

            <div className="mode-grid" role="radiogroup" aria-label="Chọn cách mua">
              <ModeCard icon={<ShoppingBag size={19} />} title="Mua một lần" description="Chọn combo khi bạn cần. Không có lịch nhắc hoặc đơn lặp lại." selected={mode === "once"} onClick={() => chooseMode("once")} />
              <ModeCard icon={<Bell size={19} />} title="Nhắc mua lại" description="Mua hôm nay, nhận lời nhắc sau 3 hoặc 6 tháng rồi tự quyết." selected={mode === "reminder"} onClick={() => chooseMode("reminder")} />
              <ModeCard icon={<RotateCcw size={19} />} title="Subscription 2.0" badge="Thử ý tưởng mới" description="Lưu lựa chọn và xem lại gói trước mỗi kỳ. Không tự động thanh toán." selected={mode === "subscription"} onClick={() => chooseMode("subscription")} />
            </div>

            {mode && view !== "success" && (
              <m.div className="builder-card" key={`${mode}-${view}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
                <div className="builder-main">
                  <div className="builder-title-row">
                    <div><span className="section-kicker">{view === "review" ? "KIỂM TRA LẠI" : "TÙY CHỈNH LỰA CHỌN"}</span><h3 id="flow-heading" tabIndex={-1}>{view === "review" ? "Gói này đã đúng ý bạn chưa?" : `Gói ${selected.name}`}</h3></div>
                    {view === "review" && <button className="back-text" onClick={() => { setView("choose"); setSkipped(false); }}><RotateCcw size={14} /> Chỉnh lựa chọn</button>}
                  </div>

                  {view === "choose" ? (
                    <>
                      {mode !== "once" && <div className="control-block"><label className="control-label">{mode === "reminder" ? "Nhắc tôi sau" : "Chu kỳ xem lại gói"}</label><div className="segmented"><button aria-pressed={cycle === 3} className={cycle === 3 ? "active" : ""} onClick={() => setCycle(3)}>3 tháng</button><button aria-pressed={cycle === 6} className={cycle === 6 ? "active" : ""} onClick={() => setCycle(6)}>6 tháng</button></div><span className="helper-text">{mode === "reminder" ? "Bạn tự mua khi nhận được lời nhắc." : "Trước mỗi kỳ, bạn có thể xác nhận, đổi hoặc bỏ qua."}</span></div>}
                      <div className="control-block"><label className="control-label">Size đồ lót</label><div className="size-options">{["S", "M", "L", "XL", "2XL"].map((size) => <button key={size} aria-pressed={underwearSize === size} className={underwearSize === size ? "active" : ""} onClick={() => setUnderwearSize(size)}>{size}</button>)}</div></div>
                      {selected.shirtCount > 0 && <div className="control-block"><label className="control-label">Size áo thun</label><div className="size-options">{["S", "M", "L", "XL", "2XL", "3XL"].map((size) => <button key={size} aria-pressed={shirtSize === size} className={shirtSize === size ? "active" : ""} onClick={() => setShirtSize(size)}>{size}</button>)}</div></div>}
                      <div className="control-block"><label className="control-label">Size tất</label><div className="size-options">{["35–38", "39–42", "43–46"].map((size) => <button key={size} aria-pressed={sockSize === size} className={sockSize === size ? "active" : ""} onClick={() => setSockSize(size)}>{size}</button>)}</div></div>
                      <div className="control-block"><label className="control-label">Ưu tiên màu</label><div className="color-options">{["Trung tính", "Đen", "Trắng"].map((value) => <button key={value} aria-pressed={color === value} className={color === value ? "active" : ""} onClick={() => setColor(value)}><span className={`swatch swatch-${value.toLowerCase().replace(" ", "-")}`} />{value}</button>)}</div></div>
                      <div className="participant-field"><label htmlFor="participant">Mã người tham gia <span>(tùy chọn, không nhập tên)</span></label><input id="participant" value={participant} onChange={(e) => setParticipant(e.target.value)} placeholder="Ví dụ: P01" maxLength={16} /></div>
                    </>
                  ) : (
                    <div className="review-panel">
                      <div className="review-status"><span className={`status-icon ${skipped ? "status-skipped" : ""}`}>{skipped ? <SkipForward size={18} /> : <PackageCheck size={18} />}</span><div><strong>{skipped ? "Bạn đã bỏ qua kỳ giao này" : mode === "reminder" ? "Lời nhắc dự kiến" : mode === "once" ? "Đơn mua một lần" : "Kỳ xem lại tiếp theo"}</strong><p>{skipped ? `Không tạo đơn hoặc thu tiền. Kỳ kế tiếp: ${reviewDate}.` : mode === "once" ? "Bạn chỉ mua gói này một lần." : mode === "reminder" ? `Prototype sẽ mô phỏng lời nhắc vào ${reviewDate}.` : `Dự kiến ${reviewDate} · Bạn sẽ xem lại trước khi đặt.`}</p></div></div>
                      <div className="review-details"><div className="review-product"><div className="review-thumbs"><img src="./images/underwear.jpg" alt="" loading="lazy" decoding="async" /><img src="./images/socks.jpg" alt="" loading="lazy" decoding="async" />{selected.shirtCount > 0 && <img src="./images/cotton-tee.jpg" alt="" loading="lazy" decoding="async" />}</div><div><strong>{selected.name} Essentials</strong><span>Đồ lót size {underwearSize}{selected.shirtCount > 0 ? ` · Áo size ${shirtSize}` : ""} · Tất {sockSize}</span><span>Màu ưu tiên: {color.toLowerCase()}</span></div></div><div className="review-price"><strong>{money(selected.price)}</strong><span>/ gói</span></div></div>
                      <div className="manual-payment-note"><CheckCircle2 size={15} /> Bạn luôn xác nhận trước khi đặt. Không có khoản thanh toán tự động.</div>
                      {skipped && <button className="restore-link" onClick={restoreCycle}><RotateCcw size={14} /> Khôi phục kỳ này</button>}
                    </div>
                  )}
                </div>

                <aside className="order-summary">
                  <span className="section-kicker">TÓM TẮT</span>
                  <div className="summary-pack"><span className="summary-monogram">{selected.name.slice(0, 1)}</span><div><strong>{selected.name} Essentials</strong><span>{selected.descriptor}</span></div></div>
                  <div className="summary-line"><span>Đồ lót Cotton Compact</span><span>3 chiếc</span></div>
                  <div className="summary-line"><span>Tất Active</span><span>3 đôi</span></div>
                  {selected.shirtCount > 0 && <div className="summary-line"><span>Áo Cotton 220GSM</span><span>{selected.shirtCount} chiếc</span></div>}
                  <div className="summary-total"><span>Giá thử nghiệm</span><strong>{money(selected.price)}</strong></div>
                  <div className="summary-small">Giá combo đề xuất · Chưa gồm phí giao hàng</div>
                  {view === "choose" ? <button className="button button-dark button-full" onClick={startReview}>{mode === "reminder" ? "Xem lời nhắc" : "Tiếp tục"}<ArrowRight size={16} /></button> : <>
                    {mode === "subscription" && !skipped && <button className="button button-soft button-full" onClick={skipCycle}><SkipForward size={16} /> Bỏ qua kỳ này</button>}
                    <button className="button button-dark button-full" onClick={confirmChoice}>{mode === "reminder" ? "Lưu lời nhắc mô phỏng" : skipped ? "Xác nhận kỳ tiếp theo" : "Xác nhận mua thử"}<ArrowRight size={16} /></button>
                    <span className="summary-no-charge">Mô phỏng thôi · Không phát sinh thanh toán</span>
                  </>}
                </aside>
              </m.div>
            )}

            {view === "success" && completed && (
              <m.div className="success-card" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
                <div className="success-icon"><Check size={26} /></div>
                <span className="section-kicker">ĐÃ GHI NHẬN LỰA CHỌN</span>
                <h3 id="flow-heading" tabIndex={-1}>{completed.mode === "reminder" ? "Lời nhắc đã được mô phỏng." : "Bạn đã xác nhận lựa chọn."}</h3>
                <p>{completed.skipped ? "Kỳ trước được bỏ qua, lựa chọn của bạn cho kỳ tiếp theo đã được ghi nhận." : "Không có đơn hàng hoặc khoản thanh toán thật nào được tạo."}{" "}
                  {completed.saved ? "Kết quả đã được lưu trên trình duyệt này." : "Kết quả chỉ có trong lượt mở này. Hãy tải CSV trước khi đóng trang."}
                </p>
                <div className="success-summary"><span>{modeLabels[completed.mode]}</span><b>{packages[completed.pack].name} · {money(packages[completed.pack].price)}</b></div>
                <div className="success-actions"><button className="button button-dark" onClick={resetFlow}>Thử lựa chọn khác <RotateCcw size={15} /></button><button className="button button-outline" onClick={exportResults}><Download size={15} /> Tải kết quả ({resultCount})</button></div>
              </m.div>
            )}
          </div>
        </section>

        <section className="research-section section-wrap">
          <div className="research-card">
            <div className="research-icon"><Info size={20} /></div>
            <div className="research-copy"><span className="section-kicker">DÀNH CHO BUỔI THỬ NGHIỆM</span><h2>Hãy hỏi về lần mua gần nhất.</h2><p>Nhóm có thể hỏi người tham gia: “Lần gần nhất bạn mua áo thun, đồ lót hoặc tất là khi nào? Điều gì khiến bạn mua lúc đó?” Ghi lại lý do chọn mua một lần, nhận nhắc hay đăng ký định kỳ.</p></div>
            <div className="research-side"><strong>Dữ liệu chỉ lưu trên máy đang dùng</strong><span>Không thu tên, email hoặc thông tin thanh toán. Tải CSV để tổng hợp sau buổi test.</span><button className="text-link" onClick={exportResults}>Tải kết quả thử <Download size={14} /></button></div>
          </div>
        </section>
      </main>

      <footer className="footer"><div className="section-wrap footer-inner"><div className="brand footer-brand"><span className="brand-mark">+</span><span>coolmate</span><span className="brand-divider" /><span className="brand-sub">ESSENTIALS</span></div><span>Student concept prototype · Không phải dịch vụ chính thức của Coolmate</span><button className="clear-data" onClick={clearResults}><X size={13} /> Xóa dữ liệu thử</button></div></footer>
      {toast && <div className="toast" role="status"><CheckCircle2 size={17} />{toast}<button onClick={() => setToast("")} aria-label="Đóng thông báo"><X size={15} /></button></div>}
    </div>
  );
}

function ModeCard({ icon, title, description, badge, selected, onClick }: { icon: React.ReactNode; title: string; description: string; badge?: string; selected: boolean; onClick: () => void }) {
  return <label className={`mode-card ${selected ? "selected" : ""}`}>
    <input className="mode-input" type="radio" name="purchase-mode" aria-label={title} checked={selected} onChange={onClick} />
    {badge && <span className="mode-badge">{badge}</span>}
    <span className="mode-icon">{icon}</span><span className="mode-radio">{selected && <Check size={13} />}</span>
    <strong>{title}</strong><span className="mode-description">{description}</span>
    <span className="mode-select">{selected ? "Đang chọn" : "Chọn cách này"}<ChevronRight size={14} /></span>
  </label>;
}

export default App;
