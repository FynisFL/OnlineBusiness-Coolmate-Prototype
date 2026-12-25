import {useRef, useState} from "react";
import {Ruler, X} from "lucide-react";
import type {CheckoutDraft} from "./checkoutDraft";
import {packages} from "./checkoutModel";
import {products} from "./Preferences";

type Key = "shirtSize" | "underwearSize" | "sockSize";
type Selection = Partial<Record<Key,string>>;
type Band = [string,number,number,number,number];
// General Coolmate charts, not measurements for a particular SKU.
const shirt: Band[] = [
  ["S",155,159,48,54],["M",160,165,55,61],["L",166,172,62,68],
  ["XL",172,177,69,75],["2XL",177,183,76,82],["3XL",184,188,83,87]
];
const underwear: Band[] = [
  ["M",155,162,51,59],["L",163,169,60,68],["XL",170,176,69,77],
  ["2XL",177,183,78,84],["3XL",184,188,85,89]
];
function match(rows: Band[], h:number, w:number) {
  const heights = rows.filter(r=>h>=r[1] && h<=r[2]).map(r=>r[0]);
  const weight = rows.find(r=>w>=r[3] && w<=r[4])?.[0];
  if(weight && heights.includes(weight)) return {size:weight, why:"Khớp cả chiều cao và cân nặng."};
  return {size:"",why:"Theo chiều cao "+(heights.join(" / ")||"ngoài bảng")+", theo cân nặng "+(weight||"ngoài bảng")+". Chọn thủ công."};
}
export default function SizeGuide({draft,update,cue}:{
  draft:CheckoutDraft; update:(v:Selection)=>void; cue:(kind:"select"|"step")=>void;
}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [previous,setPrevious]=useState<number[]>([]);
  const [result,setResult]=useState<number[]|null>(null);
  const [choice,setChoice]=useState<Selection>({});
  const [saved,setSaved]=useState(false);
  const withShirt=!!packages[draft.pack].shirtCount;
  const items=products.slice(withShirt?0:1);
  function suggest([h,w,shoe]:number[]) {
    const sock=shoe>=39 && shoe<=42 ? "39–42" : shoe>=43 && shoe<=46 ? "43–46" : "";
    return {shirtSize:match(shirt,h,w),underwearSize:match(underwear,h,w),
      sockSize:{size:sock,why:sock?"Theo cỡ giày EU "+shoe+".":"Ngoài khoảng cỡ giày 39–46. Kiểm tra lại trước khi chọn."}};
  }
  function resetScroll(){ref.current?.scrollTo(0,0)}
  return <div className="fit">
    <button type="button" className="fit-open" onClick={()=>{
      cue("step");setSaved(false);setResult(null);setChoice({});ref.current?.showModal();resetScroll();
    }}><Ruler size={18}/>Tìm size của bạn</button>
    <span role="status">{saved?"Đã áp dụng · Có thể chỉnh bên dưới":(withShirt?"Áo và quần":"Quần lót")+" theo số đo · Tất theo cỡ giày"}</span>
    <dialog ref={ref} aria-labelledby="fit-title" onClose={()=>{setPrevious([]);ref.current?.querySelectorAll("input").forEach(el=>el.value="");setResult(null);setChoice({})}}>
      <header><b>{packages[draft.pack].name} Essentials</b><button type="button" aria-label="Đóng hướng dẫn" onClick={()=>ref.current?.close()}><X/></button></header>
      <h3 id="fit-title">{result?"02 / Kiểm tra size":"01 / Tìm size của bạn"}</h3>
      {!result ? <form key="measure" autoComplete="off" onSubmit={e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        const values=["height","weight","shoe"].map(k=>Number(data.get(k)));
        const matches=suggest(values);
        const next:Selection={};
        items.forEach(([,key])=>{if(matches[key].size)next[key]=matches[key].size});
        setChoice(next);setResult(values);cue("step");resetScroll();
      }}>
        <p>Đo chiều cao khi đứng thẳng, không đi giày. Nhập số nguyên và xem cỡ EU trên nhãn giày.</p>
        <div className="fit-inputs">
          <label>Chiều cao (cm)<input type="number" inputMode="numeric" name="height" defaultValue={previous[0]} min="130" max="220" required placeholder="168"/></label>
          <label>Cân nặng (kg)<input type="number" inputMode="numeric" name="weight" defaultValue={previous[1]} min="35" max="160" required placeholder="65"/></label>
          <label>Cỡ giày (EU)<input type="number" inputMode="numeric" name="shoe" defaultValue={previous[2]} min="20" max="60" required placeholder="41"/></label>
        </div>
        <p>Số đo chỉ dùng trong cửa sổ này. Bạn có thể chọn size trực tiếp trên trang gói.</p>
        <button className="button button-dark">Xem gợi ý</button>
      </form> : <form key="confirm" onSubmit={e=>{
        e.preventDefault();update(choice);setSaved(true);ref.current?.close();
      }}>
        <p>{result[0]} cm · {result[1]} kg · EU {result[2]} <button type="button" className="fit-edit" onClick={()=>{
          setPrevious(result);setResult(null);resetScroll();
        }}>Sửa số đo</button></p>
        {items.map(([name,key,,sizes])=>{
          const info=suggest(result)[key];
          return <label className="fit-row" key={key}><span>{name}{key==="shirtSize" && draft.pack==="plus"?" (2 áo cùng size)":""}
            <small>{info.size && "Gợi ý "+info.size+". "}{info.why}</small></span>
            <select required aria-label={"Xác nhận "+name} value={choice[key]||""} onChange={e=>setChoice({...choice,[key]:e.target.value})}>
              <option value="" disabled>Chọn</option>{sizes.map(s=><option key={s}>{s}</option>)}
            </select></label>;
        })}
        <p>Kiểm tra từng dòng trước khi áp dụng. Độ vừa còn tùy dáng người và kiểu sản phẩm.</p>
        <button className="button button-dark" disabled={items.some(([,key])=>!choice[key])}>Áp dụng cho gói</button>
      </form>}
      <details><summary>Bảng size tham khảo</summary>
        {(withShirt?[shirt,underwear]:[underwear]).map(rows=><table key={rows===shirt?"tee":"trunks"}>
          <caption>{rows===shirt?"Áo thun":"Quần lót"}</caption>
          <thead><tr><th>Size</th><th>Cao (cm)</th><th>Nặng (kg)</th></tr></thead>
          <tbody>{rows.map(([s,a,b,c,d])=><tr key={s}><td>{s}</td><td>{a}–{b}</td><td>{c}–{d}</td></tr>)}</tbody>
        </table>)}
        <p>Tất theo cỡ giày EU 39–42 hoặc 43–46. {withShirt && "Áo 4XL cần chọn tay vì bảng chưa có số đo."}</p>
        <p>Bảng chung của Coolmate, có thể khác từng mẫu. {withShirt && <a href="https://www.coolmate.me/collection/ao-in-hinh-den?size=4xl" target="_blank" rel="noreferrer">Áo thun</a>} <a href="https://www.coolmate.me/blog/cach-chon-size-quan-lot-nam-theo-can-nang" target="_blank" rel="noreferrer">Quần lót</a></p>
      </details>
    </dialog>
  </div>;
}
