import pages from "./pages.json";
import { useRef, useState } from "react";
import { ArrowDown, ZoomIn, X } from "lucide-react";
import type { CheckoutDraft } from "./checkoutDraft";
import { packages, money } from "./checkoutModel";
import { products } from "./Preferences";
import "./everyday.css";

import SizeGuide from "./SizeGuide";

const catalog = [
  { image: "./images/cotton-tee.jpg", alt: "Mẫu mặc áo thun trắng Coolmate Regular Fit", name: "1 áo thun", sku: "TSZ959", price: 189000,
    fabric: "100% cotton Úc · 220 GSM", benefit: "Dáng Regular Fit dễ phối cùng quần jeans hoặc quần short." },
  { image: "./images/underwear.jpg", alt: "Mẫu mặc quần lót Coolmate Cotton Compact màu xanh đậm", name: "3 quần lót Cotton Compact", sku: "TRA289", price: 259000,
    fabric: "95% cotton · 5% spandex", benefit: "Spandex giúp vải co giãn khi bạn ngồi hoặc di chuyển." },
  { image: "./images/socks.jpg", alt: "Tất Coolmate Active cổ ngắn", name: "3 đôi tất Active", sku: "SKZ595", price: 129000,
    fabric: "Cotton", benefit: "Chọn theo cỡ giày và luân phiên ba đôi trong tuần." }
];

const questions = [
  ["Chưa chắc size của mình?", "Bấm “Tìm size của bạn” để xem gợi ý cho từng món. Bạn có thể sửa lại ở bước tùy chọn trước khi xác nhận."],
  ["Bao lâu nên thay quần lót nam?", "Bạn có thể kiểm tra xem vải có bị sờn, lưng quần có bị giãn hay quần còn vừa không. Mốc 3 hoặc 6 tháng trên prototype chỉ là lịch nhắc bạn tự chọn. Bạn quyết định khi nào cần mua mới."],
  ["Khi nào nên chọn gói định kỳ?", "Nếu thường mua lại cùng một gói, bạn có thể lưu lựa chọn và xem lại sau 3 hoặc 6 tháng. Đến kỳ, bạn có thể đổi gói, bỏ qua hoặc tự xác nhận. Nếu chỉ cần lời nhắc, hãy chọn Nhắc mua lại."],
  ["Có tự trừ tiền hoặc giao hàng thật không?", "Không. Đây là bản thử nghiệm. Mọi đơn đều do bạn xác nhận, không thu tiền hay giao hàng thật. Phí giao mô phỏng là 0đ."],
  ["Nếu mặc không vừa thì sao?", "Chính sách đổi trả riêng cho gói chưa chốt. Hãy kiểm tra lại từng size trước khi xác nhận."]
];

export default function PackDetails({draft, update, cue}: {
  draft: CheckoutDraft;
  update: (changes: Partial<CheckoutDraft>) => void;
  cue: (kind: "select" | "step") => void;
}) {
  const pack = packages[draft.pack];
  const offset = pack.shirtCount ? 0 : 1;
  const options = products.slice(offset);
  const items = catalog.slice(offset).map(v => v === catalog[0]
    ? {...v, name: pack.shirtCount + " áo thun", price: v.price * pack.shirtCount} : v);
  const [index, setIndex] = useState(0);
  const item = items[index];
  const dialog = useRef<HTMLDialogElement>(null);
  function showModes() {
    cue("step");
    const modes = document.getElementById("purchase-modes");
    modes?.focus({preventScroll:true});
    modes?.scrollIntoView({block:"start"});
  }
  return <>
    <div className="ed">
      <div className="ed-grid">
        <div className="ed-gallery">
          <button className="ed-photo" aria-label={"Phóng to ảnh " + item.alt} onClick={() => {cue("select"); dialog.current?.showModal();}}>
            <img key={index} src={item.image} alt={item.alt + " " + item.sku + " – " + item.fabric}/>
            <span>0{index+1} / 0{items.length}</span><ZoomIn size={20}/>
          </button>
          <div className="ed-thumbs">
            {items.map((v,i) => <button key={v.sku} aria-label={"Xem " + v.name} aria-pressed={index===i}
              onClick={()=>{setIndex(i); cue("select");}}><img src={v.image} alt=""/></button>)}
          </div>
          <div className="ed-caption" aria-live="polite"><strong>{item.fabric}</strong> · {item.sku}<br/>{item.benefit}</div>
          <dialog ref={dialog} className="ed-dialog" aria-label={item.name} onClick={e=>{if(e.target===dialog.current) dialog.current.close();}}>
            <button aria-label="Đóng ảnh" onClick={()=>dialog.current?.close()}><X/></button>
            <img src={item.image} alt={item.alt + " " + item.sku + " – " + item.fabric}/><p>{item.fabric} · {item.sku}</p>
          </dialog>
        </div>
        <div className="ed-buy">
          <div className="ed-label">PROTOTYPE SINH VIÊN · ESSENTIALS 3.0</div>
          <h1 id="catalog-heading" tabIndex={-1}>{pages[draft.pack].h}</h1>
          <p>{pages[draft.pack].description}</p>
          <div className="ed-price"><strong>{money(pack.price)}</strong><del>{money(pack.separate)}</del><b>Tiết kiệm {money(pack.separate-pack.price)}</b></div>
          <SizeGuide draft={draft} update={update} cue={cue}/>
          <div className="ed-list">
            {items.map((v,i)=>{
              const [label,key,,sizes] = options[i];
              return <div key={v.sku}>
                <button aria-pressed={i===index} onClick={()=>{setIndex(i);cue("select");document.querySelector(".ed-gallery")?.scrollIntoView({block:"nearest"});}}>
                  {v.name}<small>{v.sku} · {v.fabric}</small>
                </button>
                <span>{money(v.price)}</span>
                <select value={draft[key]} aria-label={"Size "+label} onChange={e=>update({[key]:e.target.value})}>
                  {sizes.map(size=><option key={size} value={size}>{size}</option>)}
                </select>
              </div>;
            })}
          </div>
          <div className="ed-note">Giá lẻ tham chiếu ngày 01/12/2026 · Giá lẻ tính theo số lượng trong gói.</div>
          <p className="ed-trust">Phí giao mô phỏng 0đ · Chính sách đổi trả gói chưa chốt.</p>
        </div>
      </div>
      <div className="ed-bar"><strong>{money(pack.price)}</strong><button className="button button-dark" onClick={showModes}>Chọn cách mua <ArrowDown size={16}/></button></div>
    </div>
    <div className="ed-faq">
      {questions.map(([q,a],i)=><details key={q}><summary onClick={()=>cue("select")}>{q}</summary><p>{a}</p>
        {i===0 && <table><thead><tr><th>Sản phẩm</th><th>Size có thể chọn</th></tr></thead><tbody>
          {options.map(([name,key,,sizes])=><tr key={key}><td>{name}</td><td>{sizes.join(" · ")}</td></tr>)}
        </tbody></table>}
      </details>)}
    </div>
    <div className="experience-heading"><h2>Bạn muốn mua thế nào?</h2><p>Chọn định kỳ để lưu gói và xem lại sau 3 hoặc 6 tháng. Bạn tự xác nhận từng đơn, không tự động trừ tiền.</p></div>
  </>;
}
