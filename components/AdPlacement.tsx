"use client";
import "./ads.css";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "./Account";
import SiteIcon from "./SiteIcon";
import { creatives } from "@/data/ads";
import { adFree, placements, type PlacementId } from "@/data/placements";
import { networks } from "@/utils/adNetworks";
import { assetPath } from "@/utils/assetPath";
import {
  hashSeed,
  pickCreatives,
  reservedCount,
  seededRandom,
  type Creative,
  type NetworkCreative,
} from "@/utils/ads";
import { track } from "@/utils/events";

const rel = "sponsored nofollow noopener noreferrer";
// Network creatives wait until utils/adNetworks.ts has a loader for them.
const supported = (c: Creative) =>
  c.kind !== "network" || !!networks[c.provider];
// Set by next.config.js when the site is built.
const builtAt = Number(process.env.ADS_BUILT_AT) || undefined;

// One clock reading and random seed per page load, so picks stay stable while
// navigating. The server snapshot (null) makes the hydration render match the
// exported HTML; the time window and the weighted pick run after it.
type Visit = { now: number; seed: number };
let current: Visit | undefined;
const readVisit = () => (current ??= { now: Date.now(), seed: Math.random() });
const serverVisit = (): Visit | null => null;
const subscribe = () => () => {};

type Format = "banner" | "cards" | "tile" | "text";

/**
 * Renderer behind components/AdSlot.tsx, loaded only for slots that have
 * creatives. Without an active creative, on ad-free routes and for pro users
 * it renders the fallback, or nothing.
 */
export default function AdPlacement({
  id,
  fallback = null,
}: {
  id: PlacementId;
  fallback?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { ready, user, profile } = useAuth();
  const visit = useSyncExternalStore(subscribe, readVisit, serverVisit);
  const pool = creatives.filter((c) => c.slot === id && supported(c));
  if (!pool.length || adFree(pathname) || profile?.plan === "pro")
    return fallback;
  const { format } = placements[id];
  // Hold the reserved box until the plan of a signed-in user is known, so
  // pro users never see an ad flash by. A slot with a fallback always ends up
  // filled, so its box is held even when no creative was active at build time.
  if (!visit || !ready || (user && !profile)) {
    const count = reservedCount(pool, id, builtAt);
    if (format === "tile")
      return count || fallback ? (
        <Frame id={id} format={format} label="" pending />
      ) : null;
    return count ? (
      <Frame id={id} format={format} label="" pending>
        {Array.from({ length: count }, (_, i) =>
          format === "cards" ? (
            <article className="card ad-card" key={i}>
              <a>
                <span className="mark" />
                <div className="card-body">
                  <strong>&nbsp;</strong>
                  <span>&nbsp;</span>
                </div>
              </a>
            </article>
          ) : (
            <span className={"ad-" + format} key={i} />
          ),
        )}
      </Frame>
    ) : null;
  }
  const picked = pickCreatives(pool, {
    slot: id,
    now: visit.now,
    random: seededRandom(visit.seed * 4294967296 ^ hashSeed(id)),
  });
  if (!picked.length) return fallback;
  return (
    <Frame id={id} format={format} label={picked[0].label}>
      {picked.map((creative) =>
        creative.kind === "network" ? (
          <NetworkUnit key={creative.id} creative={creative} />
        ) : (
          <CreativeLink key={creative.id} id={id} creative={creative} />
        ),
      )}
    </Frame>
  );
}

function Frame({
  id,
  format,
  label,
  pending = false,
  children,
}: {
  id: PlacementId;
  format: Format;
  label: string;
  pending?: boolean;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  // ad_view fires once per mount, when half of the slot is on screen.
  useEffect(() => {
    const node = ref.current;
    if (pending || !node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        track("ad_view", id);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [id, pending]);
  const props = {
    className:
      "ad-slot ad-slot-" +
      format +
      (format === "tile" ? " hero-tile" : "") +
      (placements[id].wrap ? " wrap" : ""),
    "data-ad-slot": id,
    "data-pending": pending ? "" : undefined,
    "aria-hidden": pending || undefined,
  };
  if (format === "text")
    return (
      <div ref={ref as React.Ref<HTMLDivElement>} {...props}>
        {children}
      </div>
    );
  return (
    <aside ref={ref} aria-label={label || undefined} {...props}>
      {format === "cards" ? <div className="grid">{children}</div> : children}
    </aside>
  );
}

const imageSrc = (image: string) =>
  image.startsWith("/") ? assetPath(image) : image;

function Art({
  creative,
}: {
  creative: Extract<Creative, { kind: "card" | "banner" }>;
}) {
  if (!creative.image) return <SiteIcon url={creative.url} name={creative.title} />;
  return (
    <span className="mark ad-art" aria-hidden="true">
      <Image
        src={imageSrc(creative.image)}
        alt=""
        width={44}
        height={44}
        unoptimized
        referrerPolicy="no-referrer"
      />
    </span>
  );
}

function CreativeLink({
  id,
  creative,
}: {
  id: PlacementId;
  creative: Exclude<Creative, NetworkCreative>;
}) {
  const link = {
    href: creative.url,
    target: "_blank",
    rel,
    "data-ad-slot": id,
    onClick: () => track("ad_click", id),
  };
  const label = <span className="ad-label">{creative.label}</span>;
  if (creative.kind === "text")
    return (
      <a className="ad-text" {...link}>
        {label}
        <span className="ad-title">{creative.title}</span>
      </a>
    );
  if (creative.kind === "tile")
    return (
      <a className="ad-tile" {...link}>
        <Image
          className="ad-cover"
          src={imageSrc(creative.image)}
          alt=""
          width={256}
          height={163}
          loading="eager"
          unoptimized
          referrerPolicy="no-referrer"
        />
        <span className="ad-body">
          <strong>{creative.title}</strong>
          {creative.desc && <span>{creative.desc}</span>}
        </span>
        {label}
      </a>
    );
  if (creative.kind === "card")
    return (
      <article className="card ad-card">
        <a {...link}>
          <Art creative={creative} />
          <div className="card-body">
            <strong>{creative.title}</strong>
            <span>
              {label}
              {creative.desc ?? new URL(creative.url).hostname}
            </span>
          </div>
        </a>
      </article>
    );
  return (
    <a className="ad-banner" {...link}>
      <Art creative={creative} />
      <span className="ad-body">
        <strong>{creative.title}</strong>
        {creative.desc && <span>{creative.desc}</span>}
      </span>
      {label}
      <ArrowUpRight className="ad-go" size={18} />
    </a>
  );
}

function NetworkUnit({ creative }: { creative: NetworkCreative }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const load = networks[creative.provider];
    if (!ref.current || !load) return;
    return load(ref.current, creative) || undefined;
  }, [creative]);
  return (
    <div className="ad-banner ad-network" data-ad-provider={creative.provider}>
      <span className="ad-label">{creative.label}</span>
      <div ref={ref} className="ad-network-unit" />
    </div>
  );
}
