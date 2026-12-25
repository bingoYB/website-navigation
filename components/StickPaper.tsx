import { sticks } from "@/data/sticks";
import { categoryOf, clauses, stickTitle } from "@/utils/sticks";
import { Painting } from "./Vista";

/** A drawn stick, written out on a slip of paper. */
export default function StickPaper({ number }: { number: number }) {
  const { verse, source, todo } = sticks[number - 1];
  return (
    <figure
      className="stick-paper"
      data-cat={categoryOf(number)}
      aria-label={verse + source}
    >
      <Painting />
      <p className="stick-top" aria-hidden="true">
        <span>{stickTitle(number)}</span>
        <span>
          <b>宜</b>
          {todo}
        </span>
      </p>
      <blockquote aria-hidden="true">
        {clauses(verse).map((clause) => (
          <p key={clause}>{clause}</p>
        ))}
      </blockquote>
      <figcaption aria-hidden="true">
        <span>{source}</span>
        <b className="seal">仙人指路</b>
      </figcaption>
    </figure>
  );
}
