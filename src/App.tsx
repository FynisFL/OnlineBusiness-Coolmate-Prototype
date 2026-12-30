import PackDetails from "./PackDetails";
import { Comparison } from "./Comparison";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Info,
  RotateCcw,
  ShoppingBag,
  SkipForward,
  Volume2,
  VolumeX,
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
import { Checkout } from "./Checkout";
import { OrderDetails } from "./OrderDetails";
import { useSoundEffects } from "./useSoundEffects";
import { checkoutSteps, newDraft, type CheckoutDraft, type Step } from "./checkoutDraft";
import { downloadFile, modeLabels, money, packages, type Mode, type PackageKey } from "./checkoutModel";

import pages from "./pages.json";

function routePack() {
  return (Object.keys(packages) as PackageKey[]).find(key => location.pathname.endsWith("/" + key + ".html"));
}
const initialPack = routePack();
const initialScreen: Screen = initialPack ? { name: "compare" } : { name: "catalog" };

type Screen =
  | { name: "catalog" }
  | { name: "checkout"; mode: Mode; step: Step; flow: string }
  | { name: "compare" }
  | { name: "orders"; id?: string; view?: "dashboard" | "renew" | "preview" };

type NavigationState = { essentials?: { screen: Screen; previous?: Screen } };

const catalog: Screen = { name: "catalog" };

function App() {
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [draft, setDraft] = useState(() => newDraft(initialPack));
  const [initialFlow] = useState(createResultId);
  const flow = useRef(initialFlow);
  const activeScreen = useRef<Screen>(initialScreen);
  const completedFlows = useRef(new Map<string, string>());
  const revealedCards = useRef(new Set<string>());
  const clearDialog = useRef<HTMLDialogElement>(null);
  const pack = draft.pack;
  const sound = useSoundEffects();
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
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    window.history.replaceState({ essentials: { screen: initialScreen } }, "");
    function restoreScreen(event: PopStateEvent) {
      let next = (event.state as NavigationState | null)?.essentials?.screen ?? catalog;
      if (next.name === "checkout") {
        const order = completedFlows.current.get(next.flow);
        if (order) next = { name: "orders", id: order };
        else if (next.flow !== flow.current) next = catalog;
      }
      const key = routePack();
      if (key && (next.name === "catalog" || next.name === "compare")) {
        next = { name: "compare" };
        setDraft(current => ({ ...current, pack: key }));
      }
      const cameFromCheckout = activeScreen.current.name === "checkout";
      activeScreen.current = next;
      setScreen(next);
      if (next.name === "catalog") {
        window.requestAnimationFrame(() => {
          const id = window.location.hash.slice(1);
          if (id === "experience" || (!id && cameFromCheckout)) focusPurchaseOptions("auto");
          else if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
          else window.scrollTo({ top: 0, behavior: "auto" });
        });
      }
    }
    window.addEventListener("popstate", restoreScreen);
    return () => {
      window.removeEventListener("popstate", restoreScreen);
      window.history.scrollRestoration = restoration;
    };
  }, []);

  useEffect(() => {
    if ((screen.name !== "catalog" && screen.name !== "compare") || window.matchMedia("(prefers-reduced-motion: reduce)").matches
      || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const key = entry.target.getAttribute("data-reveal");
        if (key) revealedCards.current.add(key);
        entry.target.classList.add("motion-visible");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.14 });
    document.querySelectorAll("[data-reveal]").forEach((card) => {
      const key = card.getAttribute("data-reveal");
      if (key && !revealedCards.current.has(key)) observer.observe(card);
    });
    return () => observer.disconnect();
  }, [screen.name]);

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

  useEffect(() => {
    const isPublic = screen.name === "catalog" || screen.name === "compare";
    const page = pages[screen.name === "compare" ? pack : "home"];
    document.title = page.title;
    document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = page.description;
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href =
      "https://fynisfl.github.io/OnlineBusiness-Coolmate-Prototype/dist/" + (screen.name === "compare" ? pack + ".html" : "");
    const robots = document.querySelector('meta[name="robots"]');
    if (isPublic) robots?.remove();
    else if (!robots) {
      const tag = document.createElement("meta");
      tag.name = "robots";
      tag.content = "noindex";
      document.head.append(tag);
    }
  }, [screen, pack]);

  function navigate(next: Screen, replace = false, key = pack) {
    const url = next.name === "compare" ? "./" + key + ".html" : "./";
    const previous = (window.history.state as NavigationState | null)?.essentials?.previous;
    const state: NavigationState = { essentials: { screen: next, previous: replace ? previous : screen } };
    if (replace) window.history.replaceState(state, "", url);
    else window.history.pushState(state, "", url);
    activeScreen.current = next;
    setScreen(next);
  }

  function confirmOrder(entry: ResearchResult) {
    if (screen.name !== "checkout" || !entry.checkout || completedFlows.current.has(screen.flow)) return;
    saveOrder(entry);
    void sound.play("success");
    completedFlows.current.set(screen.flow, entry.checkout.id);
    setDraft(newDraft(entry.checkout.pack));
    flow.current = createResultId();
    navigate({ name: "orders", id: entry.checkout.id }, true);
  }

  function exportResults() {
    const results = [...readResearchResults().filter((entry) => !pendingIds.has(entry.checkout?.id)), ...temporaryResults];
    if (results.length) downloadFile("coolmate-prototype-research.csv", createResultsCsv(results), "text/csv;charset=utf-8");
    else setToast("Chưa có lựa chọn nào được lưu.");
  }

  function focusPurchaseOptions(behavior: ScrollBehavior) {
    document.getElementById("experience")?.scrollIntoView({ block: "start", behavior });
    document.getElementById("catalog-heading")?.focus({ preventScroll: true });
  }

  function openCatalog(reset = true) {
    if (reset) {
      flow.current = createResultId();
      setDraft(newDraft());
    }
    navigate(catalog);
    window.requestAnimationFrame(() => focusPurchaseOptions("auto"));
  }

  function compare(pack?: PackageKey) {
    if (pack) updateDraft({pack});
    else void sound.play("step");
    navigate({ name: "compare" }, false, pack);
  }

  useEffect(() => {
    if (screen.name === "compare") focusPurchaseOptions("auto");
  }, [screen]);

  function openCheckout(mode: Mode) {
    void sound.play("step");
    navigate({ name: "checkout", mode, step: "package", flow: flow.current });
  }

  function goToStep(step: Step) {
    if (screen.name !== "checkout" || step === screen.step) return;
    void sound.play("step");
    navigate({ ...screen, step });
  }

  function goBackFromCheckout() {
    if (screen.name !== "checkout") return;
    const steps = checkoutSteps(screen.mode);
    const previousStep = steps[steps.indexOf(screen.step) - 1];
    const previous = (window.history.state as NavigationState | null)?.essentials?.previous;
    if ((!previousStep && (previous?.name === "catalog" || previous?.name === "compare")) ||
      (previous?.name === "checkout" && previous.flow === screen.flow && previous.mode === screen.mode && previous.step === previousStep)) {
      window.history.back();
    } else if (previousStep) {
      goToStep(previousStep);
    } else {
      openCatalog(false);
    }
  }

  function updateDraft(changes: Partial<CheckoutDraft>) {
    if (changes.pack || changes.cycle || changes.payment || Object.keys(changes).some(key => /(Size|Color)$/.test(key))) void sound.play("select");
    setDraft((current) => ({ ...current, ...changes }));
  }

  function purchaseAgain(entry: ResearchResult) {
    if (!entry.checkout) return;
    flow.current = createResultId();
    setDraft(newDraft(entry.checkout.pack, entry));
    openCheckout(entry.checkout.mode);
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

  const methods = (
        <section className="experience-section" id="experience">
          <div className="section-wrap experience-wrap">
            {screen.name === "compare" && <a className="text-link flow-back" href="./#packages" onClick={e => { e.preventDefault(); navigate(catalog); requestAnimationFrame(() => document.getElementById("packages")?.scrollIntoView()); }}>← Xem các gói</a>}
            {screen.name === "compare" ?
              <PackDetails key={pack} draft={draft} update={updateDraft} cue={sound.play} /> :
            <div className="experience-heading">
              <div><h2 id="catalog-heading" tabIndex={-1}>Bạn muốn mua thế nào?</h2></div>
              <p>Gói đang chọn <strong>{packages[pack].name} Essentials · {money(packages[pack].price)}</strong></p>
            </div>}
            <div className="mode-grid" id="purchase-modes" tabIndex={-1}>
              <ModeCard icon={<ShoppingBag size={20} />} mode="once" description="Mua gói này một lần. Khi cần thêm, bạn tự đặt đơn mới." action="Mua một lần" onClick={() => openCheckout("once")} />
              <ModeCard icon={<Bell size={20} />} mode="reminder" description="Mua gói hôm nay và lên lịch nhắc mua lại sau 3 hoặc 6 tháng." action="Mua và đặt lịch nhắc" onClick={() => openCheckout("reminder")} />
              <ModeCard icon={<RotateCcw size={20} />} mode="subscription" description="Thử đăng ký mua đồ lót nam định kỳ cùng các món trong gói. Sau 3 hoặc 6 tháng, bạn có thể xác nhận hoặc bỏ qua." action="Thiết lập gói định kỳ" onClick={() => openCheckout("subscription")} />
            </div>
          </div>
        </section>

  );
  return (
    <div className="site-shell">
      <div className="prototype-ribbon">
        <span className="ribbon-dot" />
        <span>Prototype sinh viên · Không nhận đơn hoặc thanh toán thật</span>
        <div className="ribbon-actions">
          <button className="export-link" onClick={exportResults}>
            <Download size={14} /> Tải kết quả thử ({resultCount})
          </button>
          {sound.supported && <button type="button" className="sound-toggle" onClick={sound.toggle}
            aria-label="Hiệu ứng âm thanh" aria-pressed={sound.enabled}>
            {sound.enabled ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
            <span>Âm thanh</span>
          </button>}
        </div>
      </div>

      <header className="topbar">
        <a className="brand" href={screen.name === "catalog" ? "#top" : "./"} aria-label="Coolmate Essentials" onClick={(event) => {
          if (screen.name === "catalog") return;
          event.preventDefault();
          navigate(catalog);
          window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "auto" }));
        }}>
          <BrandIdentity />
        </a>
        {screen.name === "catalog" && <nav className="desktop-nav" aria-label="Điều hướng chính">
          <a href="#how-it-works">Cách hoạt động</a>
          <a href="#packages">Các gói</a>
          <a href="#experience" onClick={e => { e.preventDefault(); compare(); }}>Trải nghiệm</a>
        </nav>}
        {orders.length > 0 ? (
          <button className="button button-outline nav-cta" onClick={() => navigate({ name: "orders" })}>
            Đơn và lịch <ShoppingBag size={16} />
          </button>
        ) : screen.name === "catalog" && (
          <a className="button button-dark nav-cta" href="#experience" onClick={e => { e.preventDefault(); compare(); }}>Chọn cách mua <ArrowRight size={16} /></a>
        )}
      </header>

      {screen.name === "compare" && <main className="motion-step">{methods}</main>}
      {screen.name === "checkout" && <Checkout mode={screen.mode} step={screen.step} draft={draft}
        onDraftChange={updateDraft} onStepChange={goToStep} onBack={goBackFromCheckout} onConfirm={confirmOrder} />}
      {screen.name === "orders" && (
        <OrderDetails orders={orders} selectedId={screen.id} saved={savedOrder}
          onSelect={(id) => navigate({ name: "orders", id }, true)}
          view={screen.view}
          onView={(id, view) => {
            void sound.play("step");
            navigate({name: "orders", id, view});
          }}
          onSave={(entry) => { saveOrder(entry); void sound.play("select"); }}
          onRenew={(entry) => {
            if (!entry.checkout || orders.some(item => item.previousId === entry.previousId)) return;
            saveOrder(entry);
            void sound.play("success");
            navigate({ name: "orders", id: entry.checkout.id, view: "dashboard" }, true);
          }}
          onSkip={(entry) => {
            saveOrder(entry);
            void sound.play("select");
          }}
          onRepeat={purchaseAgain} onExit={() => openCatalog()} />
      )}

      {screen.name === "catalog" && <main id="top">
        <section className="hero section-wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-label">ESSENTIALS 3.0 · SUBSCRIPTION 2.0</p>
            <h1 id="hero-title">Đồ thiết yếu.<br /><span>Theo nhịp của bạn.</span></h1>
            <p className="hero-intro">Áo thun, quần lót và tất cho mỗi ngày. Mua một lần, đặt lịch nhắc hoặc chủ động xem lại gói sau 3 hay 6 tháng.</p>
            <div className="hero-actions">
              <a className="button button-light" href="#packages">Xem các gói <ArrowRight size={18} /></a>
              <a className="hero-link" href="#experience" onClick={e => { e.preventDefault(); compare(); }}>Chọn cách mua <ArrowDown size={16} /></a>
            </div>
            <div className="hero-trust"><span><Check size={15} /> Tự xác nhận từng đơn</span><span><Check size={15} /> Linh hoạt bỏ qua kỳ</span></div>
          </div>
          <div className="hero-art">
            <div className="hero-photo-main">
              <img
                src="./images/cotton-220-hero-720.webp"
                srcSet="./images/cotton-220-hero-720.webp 720w, ./images/cotton-220-hero-1440.webp 1440w"
                sizes="(max-width: 680px) calc(100vw - 30px), (max-width: 1304px) 47vw, 600px"
                alt="Mẫu mặc áo thun trắng Cotton 220GSM Coolmate"
                fetchPriority="high"
                width="1440"
                height="1920"
              />
            </div>
            <span className="hero-product-label">Áo thun Cotton 220GSM</span>
          </div>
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
            <div><h2>Các gói Essentials</h2></div>
            <p>Các mức giá dưới đây là giá đề xuất để nhóm thử nghiệm. Không phải ưu đãi hoặc giá bán chính thức.</p>
          </div>
          <div className="package-grid">
            {(Object.entries(packages) as [PackageKey, typeof packages[PackageKey]][]).map(([key, item]) => (
              <a href={`./${key}.html`} key={key} data-reveal={`package-${key}`} className={`package-card ${pack === key ? "selected" : ""}`} onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); compare(key); } }}>
                <div className="package-image-row">
                  {item.shirtCount > 0 && <div className="mini-product"><img src="./images/cotton-tee.jpg" alt="" loading="lazy" decoding="async" width="450" height="432" /></div>}
                  <div className="mini-product"><img src="./images/underwear.jpg" alt="" loading="lazy" decoding="async" width="450" height="432" /></div>
                  <div className="mini-product"><img src="./images/socks.jpg" alt="" loading="lazy" decoding="async" width="450" height="432" /></div>
                </div>
                <div className="package-top"><span>{item.name} Essentials</span><span className="radio-mark">{pack === key && <Check size={14} />}</span></div>
                <p className="package-desc">{item.descriptor}</p>
                <div className="package-includes">3 quần lót · 3 đôi tất{item.shirtCount > 0 && ` · ${item.shirtCount} áo thun`}</div>
                <div className="package-price"><strong>{money(item.price)}</strong><del>{money(item.separate)}</del></div>
                <div className="package-saving">Tiết kiệm {money(item.separate - item.price)} so với giá lẻ tham chiếu</div>
              </a>
            ))}
          </div>
          <Comparison choose={compare} />
          <p className="package-footnote"><Info size={14} /> Giá combo đề xuất; mức tiết kiệm chưa bao gồm phí vận chuyển và khuyến mãi khác.</p>
        </section>

        {methods}
        <section className="research-section section-wrap">
          <div className="research-card">
            <div className="research-icon"><Info size={20} /></div>
            <div className="research-copy"><span className="section-kicker">DÀNH CHO BUỔI THỬ NGHIỆM</span><h2>Hãy hỏi về lần mua gần nhất.</h2><p>Nhóm có thể hỏi người tham gia: “Lần gần nhất bạn mua áo thun, đồ lót hoặc tất là khi nào? Điều gì khiến bạn mua lúc đó?” Ghi lại lý do chọn mua một lần, nhận nhắc hay đăng ký định kỳ.</p></div>
            <div className="research-side"><strong>Dữ liệu chỉ lưu trên máy đang dùng</strong><span>Không thu tên, email hoặc thông tin thanh toán. Tải CSV để tổng hợp sau buổi test.</span><button className="text-link" onClick={exportResults}>Tải kết quả thử <Download size={14} /></button></div>
          </div>
        </section>
      </main>}

      <footer className="footer">
        <div className="section-wrap footer-inner">
          <div className="brand footer-brand"><BrandIdentity /></div>
          <p className="footer-notice">Prototype sinh viên · Không phải website bán hàng của Coolmate</p>
          <button className="clear-data" onClick={() => clearDialog.current?.showModal()}><X size={13} /> Xóa dữ liệu thử</button>
        </div>
        <div className="section-wrap footer-credit">
          <div className="footer-creator">
            <span className="footer-credit-label">© 2026 · Prototype by</span>
            <strong>FynisFL</strong>
            <span>Nguyễn Trường Duy</span>
          </div>
          <a className="footer-profile" href="https://www.linkbout.com/fynis" target="_blank" rel="noopener noreferrer"
            aria-label="Hồ sơ cá nhân của Nguyễn Trường Duy (mở tab mới)">
            Hồ sơ cá nhân <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </footer>
      <dialog className="clear-dialog" ref={clearDialog} aria-labelledby="clear-title" aria-describedby="clear-description">
        <h2 id="clear-title">Xóa dữ liệu thử?</h2>
        <p id="clear-description">Thao tác này xóa {resultCount} lượt thử đã lưu trong trình duyệt này. Hãy tải CSV trước nếu bạn cần giữ kết quả.</p>
        <form method="dialog" className="dialog-actions">
          <button className="button button-outline" autoFocus>Hủy</button>
          <button className="button button-dark" onClick={clearResults}>Xóa dữ liệu</button>
        </form>
      </dialog>
      {toast && <div className="toast" role="status"><CheckCircle2 size={17} />{toast}<button onClick={() => setToast("")} aria-label="Đóng thông báo"><X size={15} /></button></div>}
    </div>
  );
}

function BrandIdentity() {
  return <>
    <img className="brand-logo" src="./brand/coolmate.png" alt="Coolmate" width="90" height="51" />
    <span className="brand-sub">Essentials</span>
  </>;
}

function ModeCard({ icon, mode, description, action, onClick }: { icon: React.ReactNode; mode: Mode; description: string; action: string; onClick: () => void }) {
  return <article className="mode-card" data-reveal={`mode-${mode}`}>
    <span className="mode-icon">{icon}</span>
    <h3>{modeLabels[mode]}</h3><p>{description}</p>
    <button type="button" className="button button-outline" onClick={onClick}>{action} <ArrowRight size={16} /></button>
  </article>;
}

export default App;
