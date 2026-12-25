/** @jest-environment jsdom */

import { render } from "@testing-library/react";
// The Node build: the browser one needs MessageChannel, missing in jsdom.
import { renderToString } from "react-dom/server.node";

// Jest has no "@/" alias here, so the component's imports are mocked by name.
jest.mock("@/data/icons.json", () => ["example.com", "github.com"], {
  virtual: true,
});
jest.mock("@/utils/assetPath", () => ({ assetPath: (p: string) => "/base" + p }), {
  virtual: true,
});

import SiteIcon, { presentable } from "../../components/SiteIcon";

describe("SiteIcon", () => {
  test("a listed host shows its self-hosted icon", () => {
    const { container } = render(
      <SiteIcon url="https://www.example.com/tools?q=1" name="Example" />,
    );
    const mark = container.querySelector(".mark");
    expect(mark).toHaveProperty("className", "mark image");
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
    expect(mark?.getAttribute("style")).toBeNull();
    const img = mark?.querySelector("img");
    expect(img?.getAttribute("src")).toBe("/base/icons/example.com.webp");
    expect(img?.getAttribute("alt")).toBe("");
    expect(img?.getAttribute("loading")).toBe("lazy");
    expect(img?.getAttribute("width")).toBe("96");
    expect(img?.getAttribute("height")).toBe("96");
    expect(mark?.textContent).toBe("");
  });

  test("an icon file wins over the hand-made mark", () => {
    const { container } = render(<SiteIcon url="https://github.com/" name="GitHub" />);
    expect(container.querySelector(".mark img")).not.toBeNull();
    expect(container.querySelector(".mark svg")).toBeNull();
  });

  test("unlisted hosts keep the hand-made mark", () => {
    const { container } = render(<SiteIcon url="https://weibo.com/" name="微博" />);
    const mark = container.querySelector(".mark");
    expect(mark?.querySelector("svg")).not.toBeNull();
    expect(mark?.querySelector("img")).toBeNull();
    expect(mark?.className).toBe("mark");
  });

  test("unlisted hosts without a mark show the first letter on a colour", () => {
    const { container } = render(<SiteIcon url="https://unknown.example.org/" name="abc 工具" />);
    const mark = container.querySelector(".mark") as HTMLElement;
    expect(mark.textContent).toBe("A");
    expect(mark.style.background).not.toBe("");
    expect(mark.querySelector("img")).toBeNull();
  });

  test("personal entries carry the lock badge, with or without an icon", () => {
    for (const url of ["https://example.com/", "https://unknown.example.org/"]) {
      const { container, unmount } = render(<SiteIcon url={url} name="Mine" personal />);
      const wrapper = container.querySelector(".personal-mark");
      expect(wrapper?.querySelector(".mark")).not.toBeNull();
      expect(wrapper?.querySelector(".personal-badge")?.textContent).toBe("仅自己可见");
      unmount();
    }
    const { container } = render(<SiteIcon url="https://example.com/" name="Public" />);
    expect(container.querySelector(".personal-badge")).toBeNull();
  });

  test("renders on the server without hooks", () => {
    const html = renderToString(<SiteIcon url="https://example.com/" name="Example" />);
    expect(html).toContain('src="/base/icons/example.com.webp"');
    expect(html).toContain('loading="lazy"');
  });
});

test("a recommended site has an icon and a real description", () => {
  const desc = "在线压缩图片，可以对比压缩前后的画质。";
  const site = { name: "Example", url: "https://example.com/", desc };
  expect(presentable(site)).toBe(true);
  expect(presentable({ ...site, desc: "压缩图片" })).toBe(false);
  expect(presentable({ ...site, url: "https://other.example.org/" })).toBe(
    false,
  );
});
