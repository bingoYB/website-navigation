import type { OfferSlot } from "@/data/promotion";

type Box = [x: number, y: number, width: number, height: number];

const rail: Box = [5, 5, 25, 74];
const row = (y: number, height: number): Box[] =>
  [0, 1, 2].map((i) => [36 + i * 31, y, 28, height]);

// The page around each place, and the place itself.
const sketches: Record<OfferSlot, { page: Box[]; spots: Box[] }> = {
  "home-hero": {
    page: [
      rail,
      [66, 9, 30, 7],
      [44, 22, 74, 9],
      [36, 38, 58, 22],
      ...row(66, 13),
    ],
    spots: [[97, 38, 30, 22]],
  },
  "category-top": {
    page: [rail, [36, 9, 32, 8], [36, 22, 90, 5], ...row(52, 11), ...row(67, 11)],
    spots: row(33, 13),
  },
  "footer-text": {
    page: [rail, ...row(9, 13), ...row(26, 13), [36, 49, 40, 5], [36, 58, 90, 1]],
    spots: [[36, 65, 44, 7]],
  },
};

/** Where a paid place sits on its page, in a few strokes. */
export default function PlaceSketch({ slot }: { slot: OfferSlot }) {
  const { page, spots } = sketches[slot];
  const boxes = (list: Box[], className: string) =>
    list.map(([x, y, width, height]) => (
      <rect
        key={x + "-" + y}
        className={className}
        x={x}
        y={y}
        width={width}
        height={height}
        rx={Math.min(3, height / 2)}
      />
    ));
  return (
    <svg className="place-sketch" viewBox="0 0 132 84" aria-hidden="true">
      {boxes(page, "sketch-page")}
      {boxes(spots, "sketch-spot")}
    </svg>
  );
}
