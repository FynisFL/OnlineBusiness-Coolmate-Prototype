import { money, packages, type PackageKey } from "./checkoutModel";

export function Comparison({ choose }: {choose: (key: PackageKey) => void}) {
  const keys = Object.keys(packages) as PackageKey[];
  const rows = [
    ["Áo thun", ...keys.map(k => packages[k].shirtCount)],
    ["Quần lót", 3, 3, 3],
    ["Tất", "3 đôi", "3 đôi", "3 đôi"],
    ["Giá lẻ", ...keys.map(k => money(packages[k].separate))],
    ["Giá gói", ...keys.map(k => money(packages[k].price))],
    ["Tiết kiệm", ...keys.map(k => money(packages[k].separate - packages[k].price))],
  ];
  return <table className="compare-plans">
    <caption>So sánh các gói Essentials</caption>
    <thead><tr><th scope="col">Sản phẩm</th>{keys.map(k => <th key={k} scope="col">{packages[k].name}</th>)}</tr></thead>
    <tbody>{rows.map(([label, ...cells]) => <tr key={label}><th scope="row">{label}</th>{cells.map((v,i) => <td key={keys[i]}>{v}</td>)}</tr>)}</tbody>
    <tfoot><tr><th scope="row">Chọn gói</th>{keys.map(k => <td key={k}><a href={`./${k}.html`} className="text-link" onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); choose(k); } }}>Chọn {packages[k].name}</a></td>)}</tr></tfoot>
  </table>;
}
