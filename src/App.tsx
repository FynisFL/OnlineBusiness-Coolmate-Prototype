import { useEffect, useState } from "react";
import { m } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Heart,
  Info,
  RotateCcw,
  ShoppingBag,
  SkipForward,
  Sparkles,
  X,
} from "lucide-react";
import {
  clearResearchResults,
  createResultsCsv,
  isResearchStorageKey,
  readResearchResults,
  saveResearchResult,
  type ResearchResult,
} from "./researchResults";
import { Checkout } from "./Checkout";
import { OrderDetails } from "./OrderDetails";
import { downloadFile, modeLabels, money, packages, type Mode, type PackageKey } from "./checkoutModel";

type Screen =
  | { name: "catalog" }
  | { name: "checkout"; mode: Mode; previous?: ResearchResult }
  | { name: "orders"; id?: string };

function App() {
  const [screen, setScreen] = useState<Screen>({ name: "catalog" });
  const [pack, setPack] = useState<PackageKey>("everyday");
  const [storedResults, setStoredResults] = useState(readResearchResults);
  const [temporaryResults, setTemporaryResults] = useState<ResearchResult[]>([]);
  const [toast, setToast] = useState("");
  const pendingIds = new Set(temporaryResults.map((entry) => entry.checkout?.id));
  const visibleResults = [...storedResults.filter((entry) => !pendingIds.has(entry.checkout?.id)), ...temporaryResults];
  const orders = visibleResults.filter((entry) => entry.checkout);
  const resultCount = visibleResults.length;

  useEffect(() => {
    const syncResults = (event: StorageEvent) => {
      if (isResearchStorageKey(event.key)) setStoredResults(readResearchResults());
    };
    window.addEventListener("storage", syncResults);
    return () => window.removeEventListener("storage", syncResults);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function saveOrder(entry: ResearchResult) {
    const details = entry.checkout;
    if (!details) return;
    const saved = saveResearchResult(details.id, new Date(details.createdAt), entry);
    if (saved) {
      setStoredResults(readResearchResults());
      setTemporaryResults((current) => current.filter((item) => item.checkout?.id !== details.id));
    } else {
      setStoredResults((current) => current.filter((item) => item.checkout?.id !== details.id));
      setTemporaryResults((current) => [...current.filter((item) => item.checkout?.id !== details.id), entry]);
    }
  }

  function confirmOrder(entry: ResearchResult) {
    saveOrder(entry);
    setScreen({ name: "orders", id: entry.checkout?.id });
  }

  function exportResults() {
    const results = [...readResearchResults().filter((entry) => !pendingIds.has(entry.checkout?.id)), ...temporaryResults];
    if (results.length) downloadFile("coolmate-prototype-research.csv", createResultsCsv(results), "text/csv;charset=utf-8");
    else setToast("Chưa có lựa chọn nào được lưu.");
  }

  function openCatalog(reset = true) {
    if (reset) setPack("everyday");
    setScreen({ name: "catalog" });
    window.requestAnimationFrame(() => {
      document.getElementById("experience")?.scrollIntoView({ block: "start", behavior: "instant" });
      document.getElementById("catalog-heading")?.focus({ preventScroll: true });
    });
  }

  function purchaseAgain(entry: ResearchResult) {
    if (!entry.checkout) return;
    setPack(entry.checkout.pack);
    setScreen({ name: "checkout", mode: entry.checkout.mode, previous: entry });
  }

  const clearResults = () => {
    setTemporaryResults([]);
    const cleared = clearResearchResults();
    setStoredResults(readResearchResults());
    setToast(cleared ? "Đã xóa dữ liệu thử nghiệm trên trình duyệt này." : "Trình duyệt không cho phép xóa dữ liệu đã lưu.");
  };

  const currentOrder = screen.name === "orders"
    ? orders.find((item) => item.checkout?.id === screen.id) ?? orders.at(-1)
    : undefined;
  const savedOrder = !currentOrder || !temporaryResults.some((entry) => entry.checkout?.id === currentOrder.checkout?.id);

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
        <a className="brand" href="#top" aria-label="Coolmate Essentials" onClick={(event) => {
          if (screen.name === "catalog") return;
          event.preventDefault();
          setScreen({ name: "catalog" });
          window.scrollTo({ top: 0, behavior: "instant" });
        }}>
          <span className="brand-mark">+</span><span>coolmate</span><span className="brand-divider" /><span className="brand-sub">ESSENTIALS</span>
        </a>
        {screen.name === "catalog" && <nav className="desktop-nav" aria-label="Điều hướng chính">
          <a href="#how-it-works">Cách hoạt động</a>
          <a href="#packages">Các gói</a>
          <a href="#experience">Trải nghiệm</a>
        </nav>}
        {orders.length > 0 ? (
          <button className="button button-outline nav-cta" onClick={() => setScreen({ name: "orders" })}>
            Đơn và lịch <ShoppingBag size={16} />
          </button>
        ) : screen.name === "catalog" && (
          <a className="button button-dark nav-cta" href="#experience">Chọn cách mua <ArrowRight size={16} /></a>
        )}
      </header>

      {screen.name === "checkout" && <Checkout mode={screen.mode} initialPack={pack} previous={screen.previous} onExit={() => openCatalog(false)} onConfirm={confirmOrder} />}
      {screen.name === "orders" && (
        <OrderDetails orders={orders} selectedId={screen.id} saved={savedOrder}
          onSelect={(id) => setScreen({ name: "orders", id })}
          onSkip={(entry) => saveOrder({ ...entry, skipped: entry.skipped === "Có" ? "Không" : "Có" })}
          onRepeat={purchaseAgain} onExit={openCatalog} />
      )}

      {screen.name === "catalog" && <main id="top">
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
              <button key={key} className={`package-card ${pack === key ? "selected" : ""}`} onClick={() => { setPack(key); document.getElementById("experience")?.scrollIntoView({ block: "start" }); }} aria-pressed={pack === key}>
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
              <div><h2 id="catalog-heading" tabIndex={-1}>Bạn muốn mua thế nào?</h2></div>
              <p>Gói đang chọn <strong>{packages[pack].name} Essentials · {money(packages[pack].price)}</strong></p>
            </div>
            <div className="mode-grid">
              <ModeCard icon={<ShoppingBag size={20} />} mode="once" description="Mua gói này một lần. Khi cần thêm, bạn tự đặt đơn mới." action="Mua một lần" onClick={() => setScreen({ name: "checkout", mode: "once" })} />
              <ModeCard icon={<Bell size={20} />} mode="reminder" description="Mua gói hôm nay và lên lịch nhắc mua lại sau 3 hoặc 6 tháng." action="Mua và đặt lịch nhắc" onClick={() => setScreen({ name: "checkout", mode: "reminder" })} />
              <ModeCard icon={<RotateCcw size={20} />} mode="subscription" description="Lưu gói và xem lại theo chu kỳ. Bạn quyết định mua hoặc bỏ qua từng kỳ." action="Thiết lập gói định kỳ" onClick={() => setScreen({ name: "checkout", mode: "subscription" })} />
            </div>
          </div>
        </section>

        <section className="research-section section-wrap">
          <div className="research-card">
            <div className="research-icon"><Info size={20} /></div>
            <div className="research-copy"><span className="section-kicker">DÀNH CHO BUỔI THỬ NGHIỆM</span><h2>Hãy hỏi về lần mua gần nhất.</h2><p>Nhóm có thể hỏi người tham gia: “Lần gần nhất bạn mua áo thun, đồ lót hoặc tất là khi nào? Điều gì khiến bạn mua lúc đó?” Ghi lại lý do chọn mua một lần, nhận nhắc hay đăng ký định kỳ.</p></div>
            <div className="research-side"><strong>Dữ liệu chỉ lưu trên máy đang dùng</strong><span>Không thu tên, email hoặc thông tin thanh toán. Tải CSV để tổng hợp sau buổi test.</span><button className="text-link" onClick={exportResults}>Tải kết quả thử <Download size={14} /></button></div>
          </div>
        </section>
      </main>}

      <footer className="footer"><div className="section-wrap footer-inner"><div className="brand footer-brand"><span className="brand-mark">+</span><span>coolmate</span><span className="brand-divider" /><span className="brand-sub">ESSENTIALS</span></div><span>Student concept prototype · Không phải dịch vụ chính thức của Coolmate</span><button className="clear-data" onClick={clearResults}><X size={13} /> Xóa dữ liệu thử</button></div></footer>
      {toast && <div className="toast" role="status"><CheckCircle2 size={17} />{toast}<button onClick={() => setToast("")} aria-label="Đóng thông báo"><X size={15} /></button></div>}
    </div>
  );
}

function ModeCard({ icon, mode, description, action, onClick }: { icon: React.ReactNode; mode: Mode; description: string; action: string; onClick: () => void }) {
  return <article className="mode-card">
    <span className="mode-icon">{icon}</span>
    <h3>{modeLabels[mode]}</h3><p>{description}</p>
    <button type="button" className="button button-outline" onClick={onClick}>{action} <ArrowRight size={16} /></button>
  </article>;
}

export default App;
