import Light from "./Luminary";

/** The brand painting, dyed with the pigment of the nearest `data-cat` and lit
    by the hour. Fills its positioned parent. */
export function Painting() {
  return (
    <span className="painting" aria-hidden="true">
      <i className="painting-art" />
      <i className="painting-dye" />
      <i className="painting-hour" />
    </span>
  );
}

/** Opening landscape behind the top of every inner page: the home scene at a
    lower height, so moving between pages stays under one sky. */
export default function Vista({ cat }: { cat?: string }) {
  return (
    <div className="vista" aria-hidden="true" data-cat={cat}>
      <div className="stars" />
      <Light />
      <div className="clouds" />
      <Painting />
      <div className="mist" />
    </div>
  );
}
