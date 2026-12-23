// Pure helpers for the extras page (easy to test and debug on their own).

import type { ExtraSelection } from "../../types/booking";
import type { Extra } from "../../types/catalog";

export type Quantities = Record<string, number>; // extra id -> quantity

export function toQuantities(selections: ExtraSelection[]): Quantities {
  return Object.fromEntries(selections.map((s) => [s.extra_id, s.quantity]));
}

export function toSelections(quantities: Quantities): ExtraSelection[] {
  return Object.entries(quantities)
    .filter(([, qty]) => qty > 0)
    .map(([extra_id, quantity]) => ({ extra_id, quantity }));
}

/** Choose one option of an exclusive group (or none with null). */
export function chooseExclusive(quantities: Quantities, extras: Extra[], group: string, extraId: string | null): Quantities {
  const next = { ...quantities };
  extras.filter((e) => e.exclusive_group === group).forEach((e) => delete next[e.id]);
  if (extraId) next[extraId] = 1;
  return next;
}

export function setQuantity(quantities: Quantities, extra: Extra, quantity: number): Quantities {
  const clamped = Math.max(0, Math.min(extra.max_quantity, quantity));
  return { ...quantities, [extra.id]: clamped };
}

export interface ExtraCategory {
  key: string;
  label: string;
  exclusiveGroup: string | null;
  extras: Extra[];
}

/** Group extras by category, keeping the order from the API. */
export function groupExtras(extras: Extra[]): ExtraCategory[] {
  const groups = new Map<string, ExtraCategory>();
  extras.forEach((extra) => {
    if (!groups.has(extra.category)) {
      groups.set(extra.category, {
        key: extra.category,
        label: extra.category_label,
        exclusiveGroup: extra.exclusive_group,
        extras: [],
      });
    }
    groups.get(extra.category)!.extras.push(extra);
  });
  return [...groups.values()];
}
