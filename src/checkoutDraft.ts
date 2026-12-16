import { type Cycle, type Mode, type PackageKey, type Payment } from "./checkoutModel";
import type { ProductColors, ResearchResult } from "./researchResults";

export type Step = "preferences" | "package" | "schedule" | "payment" | "review";

export function checkoutSteps(mode: Mode): Step[] {
  return mode === "once" ? ["package", "preferences", "payment", "review"] : ["package", "preferences", "schedule", "payment", "review"];
}

export type CheckoutDraft = ProductColors & {
  pack: PackageKey;
  shirtSize: string;
  underwearSize: string;
  sockSize: string;
  color: string;
  cycle: Cycle;
  time: string;
  payment: Payment | null;
  participant: string;
  anchor: number;
};

export function newDraft(pack: PackageKey = "everyday", previous?: ResearchResult): CheckoutDraft {
  return {
    pack,
    shirtSize: previous?.shirtSize && previous.shirtSize !== "Không áp dụng" ? previous.shirtSize : "L",
    underwearSize: previous?.underwearSize ?? "L",
    sockSize: previous?.sockSize ?? "39–42",
    color: previous?.sockColor ? "Trung tính" : previous?.color ?? "Trung tính",
    shirtColor: previous?.shirtColor, underwearColor: previous?.underwearColor, sockColor: previous?.sockColor,
    cycle: previous?.checkout?.cycle ?? 3,
    time: previous?.checkout?.time ?? "09:00",
    payment: null,
    participant: previous?.participant ?? "",
    anchor: Date.now(),
  };
}
