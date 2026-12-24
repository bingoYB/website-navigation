import { offers } from "../../data/offers";
import { placements } from "../../data/placements";

test("every place for sale is live and has room for all it sells", () => {
  for (const { slot, seats } of offers) {
    expect(placements[slot].live).toBe(true);
    expect(seats).toBeLessThanOrEqual(placements[slot].max);
  }
  expect(new Set(offers.map(({ slot }) => slot)).size).toBe(offers.length);
});
