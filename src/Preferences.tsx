import type { Plan } from "./researchResults";
import { packages } from "./checkoutModel";

const sizes = ["S", "M", "L", "XL", "2XL"];
const colors = ["Trung tính", "Đen", "Trắng"];
export const products = [
  ["Áo thun", "shirtSize", "shirtColor", [...sizes, "3XL", "4XL"]],
  ["Đồ lót", "underwearSize", "underwearColor", [...sizes.slice(1), "3XL"]],
  ["Tất", "sockSize", "sockColor", ["39–42", "43–46"]],
] as const;

export function colorSummary(plan: Plan) {
  return products.slice(packages[plan.pack].shirtCount ? 0 : 1)
    .map(([label, , color]) => label + " " + (plan[color] ?? plan.color)).join(" · ");
}

export function Preferences({ plan, change }: {plan: Plan; change: (patch: Partial<Plan>) => void}) {
  return <>{products.slice(packages[plan.pack].shirtCount ? 0 : 1).map(([name, size, color, options]) =>
    <fieldset key={size}><legend>{name} · {size === "shirtSize" ? packages[plan.pack].shirtCount : size === "sockSize" ? "3 đôi" : 3}</legend>
      <div className="preference-grid">
        <label className="flow-field">Size {name.toLowerCase()}<select value={plan[size]} onChange={e => change({[size]: e.target.value})}>
          {options.map(v => <option key={v}>{v}</option>)}
        </select></label>
        <label className="flow-field">Màu {name.toLowerCase()}<select value={plan[color] ?? plan.color} onChange={e => change({[color]: e.target.value})}>
          {colors.map(v => <option key={v}>{v}</option>)}
        </select></label>
      </div>
    </fieldset>)}</>;
}
