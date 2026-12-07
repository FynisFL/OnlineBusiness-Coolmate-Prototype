import { type Cycle, type Mode, type PackageKey, type Payment } from "./checkoutModel";
import type { ResearchResult } from "./researchResults";

export type Step = "package" | "schedule" | "payment" | "review";

export function checkoutSteps(mode: Mode): Step[] {
  return mode === "once" ? ["package", "payment", "review"] : ["package", "schedule", "payment", "review"];
}

export type CheckoutDraft = {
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
    color: previous?.color ?? "Trung tính",
    cycle: previous?.checkout?.cycle ?? 3,
    time: previous?.checkout?.time ?? "09:00",
    payment: null,
    participant: previous?.participant ?? "",
    anchor: Date.now(),
  };
}
