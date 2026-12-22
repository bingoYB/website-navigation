/** @jest-environment jsdom */

import { act, fireEvent, render } from "@testing-library/react";
// The Node build: the browser one needs MessageChannel, missing in jsdom.
import { renderToString } from "react-dom/server.node";
import { placements } from "../../data/placements";
import { parseAds, type CreativeInput } from "../../utils/ads";

// Jest has no "@/" alias here, so the component's imports are mocked by name.
const mockCreatives = [];
const mockTrack = jest.fn();
let mockPath = "/";
let mockAuth: {
  ready: boolean;
  user: { id: string } | null;
  profile: { plan: string } | null;
} = { ready: true, user: null, profile: null };
jest.mock("@/data/ads", () => ({ creatives: mockCreatives }), { virtual: true });
jest.mock(
  "@/data/placements",
  () => jest.requireActual("../../data/placements"),
  { virtual: true },
);
jest.mock("@/utils/ads", () => jest.requireActual("../../utils/ads"), {
  virtual: true,
});
jest.mock("@/utils/adNetworks", () => ({ networks: {} }), { virtual: true });
jest.mock("@/utils/assetPath", () => ({ assetPath: (p: string) => p }), {
  virtual: true,
});
jest.mock(
  "@/utils/events",
  () => ({ track: (...args: unknown[]) => mockTrack(...args) }),
  { virtual: true },
);
jest.mock("../../components/ads.css", () => ({}));
jest.mock("../../components/Account", () => ({ useAuth: () => mockAuth }));
jest.mock("../../components/SiteIcon", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("next/navigation", () => ({ usePathname: () => mockPath }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));
jest.mock("next/dynamic", () => ({
  __esModule: true,
  default: () =>
    function Loaded(props: object) {
      const { default: Placement } = jest.requireActual(
        "../../components/AdPlacement",
      );
      return <Placement {...props} />;
    },
}));

import AdPlacement from "../../components/AdPlacement";

const banner = {
  id: "promo",
  slot: "home-mid",
  kind: "banner",
  label: "广告",
  title: "示例横幅",
  url: "https://example.org/",
} satisfies CreativeInput;
function use(...list: CreativeInput[]) {
  mockCreatives.splice(0, mockCreatives.length, ...parseAds(list));
}

beforeEach(() => {
  use(banner);
  mockPath = "/";
  mockAuth = { ready: true, user: null, profile: null };
  mockTrack.mockClear();
});

test("the exported HTML holds an empty, hidden box instead of the ad", () => {
  mockAuth = { ready: false, user: null, profile: null };
  const html = renderToString(<AdPlacement id="home-mid" />);
  expect(html).toMatch(/data-ad-slot="home-mid"/);
  expect(html).toMatch(/data-pending=""/);
  expect(html).toMatch(/aria-hidden="true"/);
  expect(html).not.toMatch(/href|示例横幅/);
});

test("renders a labeled sponsored link and tracks clicks", () => {
  const { container } = render(<AdPlacement id="home-mid" />);
  const link = container.querySelector("a");
  expect(link.getAttribute("rel")).toBe("sponsored nofollow noopener noreferrer");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.dataset.adSlot).toBe("home-mid");
  expect(link.textContent).toContain("广告");
  expect(container.querySelector("[data-pending]")).toBeNull();
  fireEvent.click(link);
  expect(mockTrack).toHaveBeenCalledWith("ad_click", "home-mid");
});

test("pro users never see ads; others wait for their plan", () => {
  mockAuth = { ready: true, user: { id: "u" }, profile: null };
  const { container, rerender } = render(<AdPlacement id="home-mid" />);
  expect(container.querySelector("[data-pending]")).not.toBeNull();
  expect(container.querySelector("a")).toBeNull();
  mockAuth = { ready: true, user: { id: "u" }, profile: { plan: "pro" } };
  rerender(<AdPlacement id="home-mid" />);
  expect(container.innerHTML).toBe("");
  mockAuth = { ready: true, user: { id: "u" }, profile: { plan: "free" } };
  rerender(<AdPlacement id="home-mid" />);
  expect(container.querySelector("a")).not.toBeNull();
});

test("nothing renders on the admin console, off-slot or after the window", () => {
  mockPath = "/admin";
  expect(render(<AdPlacement id="home-mid" />).container.innerHTML).toBe("");
  mockPath = "/";
  expect(render(<AdPlacement id="guide-end" />).container.innerHTML).toBe("");
  use({ ...banner, end: "2020-01-01" });
  expect(render(<AdPlacement id="home-mid" />).container.innerHTML).toBe("");
});

test("promoted cards fill up to the placement maximum", () => {
  use(
    ...["a", "b", "c", "d", "e"].map((id) => ({
      ...banner,
      id,
      slot: "category-top" as const,
      kind: "card" as const,
      label: "推广" as const,
    })),
  );
  const { container } = render(<AdPlacement id="category-top" />);
  expect(container.querySelectorAll(".card")).toHaveLength(
    placements["category-top"].max,
  );
  container
    .querySelectorAll("a")
    .forEach((a) => expect(a.textContent).toContain("推广"));
});

describe("a slot with a fallback is never left empty", () => {
  const tile = {
    ...banner,
    slot: "home-hero",
    kind: "tile",
    image: "/sponsors/tile.png",
  } satisfies CreativeInput;
  const slot = <AdPlacement id="home-hero" fallback={<p>今日指路</p>} />;

  test("shows the labeled ad while one is active", () => {
    use(tile);
    const { container } = render(slot);
    const link = container.querySelector("a.ad-tile");
    expect(link?.textContent).toBe("示例横幅广告");
    expect(link?.getAttribute("rel")).toContain("sponsored");
    expect(container.querySelector("p")).toBeNull();
  });

  test("holds a blank tile until the plan is known, even for a later ad", () => {
    use({ ...tile, start: "2999-01-01" });
    mockAuth = { ready: true, user: { id: "u" }, profile: null };
    const { container } = render(slot);
    const frame = container.querySelector("[data-pending]");
    expect(frame?.className).toContain("hero-tile");
    expect(container.textContent).toBe("");
  });

  test("falls back for pro users, expired ads and empty slots", () => {
    use(tile);
    mockAuth = { ready: true, user: { id: "u" }, profile: { plan: "pro" } };
    expect(render(slot).container.innerHTML).toBe("<p>今日指路</p>");
    mockAuth = { ready: true, user: null, profile: null };
    use({ ...tile, end: "2020-01-01" });
    expect(render(slot).container.innerHTML).toBe("<p>今日指路</p>");
    use();
    expect(render(slot).container.innerHTML).toBe("<p>今日指路</p>");
  });
});

test("ad_view fires once when half the slot is on screen", () => {
  let notify: (entries: { isIntersecting: boolean }[]) => void;
  const disconnect = jest.fn();
  window.IntersectionObserver = jest.fn((callback) => {
    notify = callback;
    return { observe: jest.fn(), disconnect };
  }) as unknown as typeof IntersectionObserver;
  render(<AdPlacement id="home-mid" />);
  act(() => notify([{ isIntersecting: false }]));
  expect(mockTrack).not.toHaveBeenCalled();
  act(() => notify([{ isIntersecting: true }]));
  expect(mockTrack).toHaveBeenCalledWith("ad_view", "home-mid");
  expect(disconnect).toHaveBeenCalled();
});

test("the slot gate renders nothing for slots without creatives", () => {
  // Loaded here, after beforeEach, because it reads the creatives on load.
  const { default: AdSlot } = jest.requireActual("../../components/AdSlot");
  expect(render(<AdSlot id="guide-end" />).container.innerHTML).toBe("");
  expect(
    render(<AdSlot id="home-hero" fallback={<p>占位</p>} />).container.innerHTML,
  ).toBe("<p>占位</p>");
  expect(
    render(<AdSlot id="home-mid" />).container.querySelector("a"),
  ).not.toBeNull();
});
