import IntentLink from "./IntentLink";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { categories } from "@/data";
import { Painting } from "./Vista";

/** End of a category page: on to the volumes before and after it. */
export default function Neighbours({ current }: { current: string }) {
  const at = categories.findIndex((item) => item.id === current);
  const count = categories.length;
  if (at < 0 || count < 3) return null;
  const previous = categories[(at + count - 1) % count];
  const next = categories[(at + 1) % count];
  return (
    <nav className="wrap neighbours" aria-label="相邻分类">
      {[previous, next].map((item, i) => (
        <IntentLink key={item.id} href={"/nav/" + item.id} data-cat={item.id}>
          <Painting />
          {i === 0 && <ArrowLeft size={20} />}
          <span>
            <small>{i ? "下一卷" : "上一卷"}</small>
            <strong>{item.title}</strong>
          </span>
          {i === 1 && <ArrowRight size={20} />}
        </IntentLink>
      ))}
    </nav>
  );
}
