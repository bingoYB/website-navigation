// Whether paid promotion is on offer, at what price and to how many visitors.
// Small on purpose: every page reads it for its links. What the places are and
// the terms are in data/offers.ts.

export type OfferSlot = "home-hero" | "category-top" | "footer-text";

type Promotion = {
  /** Yuan for one period (offerDays in data/offers.ts). Set by the owner. */
  prices: Record<OfferSlot, number>;
  /**
   * Visitors of the period it names, such as "2027 年 1 月": the sum of metric
   * visitor, label month in daily_counts.
   */
  audience: { period: string; visitors: number };
};

/**
 * Undefined while promotion is closed: /promote then shows the 404 page and
 * nothing links to it. Filling it in opens the page and all its links.
 */
export const promotion: Promotion | undefined = undefined;
