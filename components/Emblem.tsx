import type { Site } from "@/data/schema";
import SiteIcon, { iconPath } from "./SiteIcon";

/** Inline style handing an icon to CSS, for glows in its own colours. */
export function iconStyle(url: string) {
  const path = iconPath(url);
  return path
    ? ({ "--icon": `url(${path})` } as React.CSSProperties)
    : undefined;
}

/** The site's icon as an exhibit, standing in its own light. */
export function Emblem({ site }: { site: Site }) {
  return (
    <div className="emblem" aria-hidden="true" style={iconStyle(site.url)}>
      <SiteIcon {...site} />
    </div>
  );
}

/** Up to five icons spread like a folding fan. */
export function Fan({ sites }: { sites: Site[] }) {
  const shown = sites.slice(0, 5);
  return (
    <div className="fan" aria-hidden="true">
      {shown.map((site, i) => (
        <span
          key={site.url}
          style={
            { "--turn": i - (shown.length - 1) / 2 } as React.CSSProperties
          }
        >
          <SiteIcon {...site} />
        </span>
      ))}
    </div>
  );
}
