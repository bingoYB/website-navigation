"use client";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Group } from "@/data/schema";
import { useLiveGroups } from "@/state/catalog";
import { groupAnchor } from "@/utils/groupAnchor";
import { Card } from "./navItem";
import Segmented from "./Segmented";

// Enough for three full rows at the widest layout; CSS trims to full rows.
const shown = 18;

type Props = {
  id: string;
  title: string;
  sub: Group[];
  /** Guide slugs by site URL. */
  links: Record<string, string>;
};

function Volume({ id, title, sub, links }: Props) {
  // Dead links stay listed on the category page; here every tile should open.
  const groups = useLiveGroups(id, sub)
    .map((group, i) => ({
      ...group,
      anchor: groupAnchor(id, group, i),
      open: group.item.filter((site) => !site.disabled),
    }))
    .filter((group) => group.open.length);
  const [chosen, setChosen] = useState("");
  const group = groups.find(({ title: name }) => name === chosen) ?? groups[0];
  if (!group) return null;
  const total = groups.reduce((sum, { item }) => sum + item.length, 0);
  return (
    <section className="volume" data-cat={id} aria-labelledby={"volume-" + id}>
      <Link className="spine" href={"/nav/" + id} prefetch={false}>
        <h3 id={"volume-" + id}>{title}</h3>
        <small>
          {total}
          <span className="sr-only"> 个网站</span>
        </small>
      </Link>
      <div className="volume-body">
        <div className="volume-head">
          <Segmented
            label={title + "细分分类"}
            value={group.title}
            onChange={setChosen}
            options={groups.map(({ title: name }) => ({
              value: name,
              label: name,
            }))}
          />
          <Link
            className="more"
            href={"/nav/" + id + "#" + group.anchor}
            prefetch={false}
            aria-label={"查看" + title + "的" + group.title}
          >
            {group.item.length} 个
            <ChevronRight size={15} />
          </Link>
        </div>
        <div className="tiles" key={group.title}>
          {group.open.slice(0, shown).map((site, i) => (
            <Card
              key={site.url + i}
              site={site}
              slug={links[site.url]}
              compact
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/** Home page directory: every category on one page, one group at a time. */
export default function Directory({
  categories,
  links,
}: {
  categories: Omit<Props, "links">[];
  links: Props["links"];
}) {
  return (
    <section className="wrap directory" aria-labelledby="directory-heading">
      <h2 id="directory-heading" className="sr-only">
        全站目录
      </h2>
      {categories.map(({ id, title, sub }) => (
        <Volume key={id} id={id} title={title} sub={sub} links={links} />
      ))}
    </section>
  );
}
