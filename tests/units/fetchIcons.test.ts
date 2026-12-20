import lib from "../../scripts/icon-lib.cjs";
import icons from "../../data/icons.json";
import sources from "../../data/icon-sources.json";

const {
  hostKey,
  isPlainHost,
  isFetchableUrl,
  iconKey,
  parseDataUri,
  sniffFormat,
  declaredSize,
  discoverCandidates,
  manifestCandidates,
  originCandidates,
  serviceCandidate,
  rankCandidates,
  choose,
  needsFetch,
  catalogHosts,
} = lib;

describe("host keys", () => {
  test("lower-cased hostname without a leading www.", () => {
    expect(hostKey("https://WWW.GitHub.com/features?x=1")).toBe("github.com");
    expect(hostKey("http://www.tool.lu")).toBe("tool.lu");
    expect(hostKey("https://www2.example.com/")).toBe("www2.example.com");
    expect(hostKey("https://doc2x.noedgeai.com/")).toBe("doc2x.noedgeai.com");
    expect(hostKey("not a url")).toBeNull();
  });

  test("only plain public DNS names get an icon", () => {
    expect(iconKey("https://example.com:8443/path")).toBe("example.com");
    expect(iconKey("https://xn--fiqs8s.cn/")).toBe("xn--fiqs8s.cn");
    for (const url of [
      "http://localhost:3000/",
      "http://app.localhost/",
      "https://printer.local/",
      "https://svc.corp.internal/",
      "http://192.168.1.10/",
      "http://8.8.8.8/",
      "http://[::1]/",
      "ftp://example.com/",
      "https://intranet/",
      "https://user:secret@example.com/",
    ]) {
      expect(iconKey(url)).toBeNull();
    }
    expect(isPlainHost("a-b.example.co.uk")).toBe(true);
    expect(isPlainHost("-bad.example.com")).toBe(false);
    expect(isFetchableUrl("javascript:alert(1)")).toBe(false);
    expect(isFetchableUrl("https://cdn.example.com/x.png")).toBe(true);
  });
});

describe("formats", () => {
  test("sniffs by leading bytes, not by name", () => {
    expect(sniffFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))).toBe("png");
    expect(sniffFormat(Buffer.from([0, 0, 1, 0, 1, 0]))).toBe("ico");
    expect(sniffFormat(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(sniffFormat(Buffer.from("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
    expect(sniffFormat(Buffer.from('\uFEFF <?xml version="1.0"?><svg/>'))).toBe("svg");
    expect(sniffFormat(Buffer.from("<!-- x --><svg viewBox='0 0 1 1'/>"))).toBe("svg");
    expect(sniffFormat(Buffer.from("<!doctype html><html><svg/></html>"))).toBeNull();
    expect(sniffFormat(Buffer.from("{}"))).toBeNull();
  });

  test("decodes image data: URIs only", () => {
    expect(parseDataUri("data:image/png;base64,iVBORw==")).toEqual(
      Buffer.from("iVBORw==", "base64"),
    );
    expect(String(parseDataUri("data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E"))).toBe(
      "<svg/>",
    );
    expect(parseDataUri("data:text/html,<script>")).toBeNull();
    expect(parseDataUri("https://example.com/a.png")).toBeNull();
  });

  test("declared sizes: the largest square, any is unbounded", () => {
    expect(declaredSize("16x16 32x32 180x180")).toBe(180);
    expect(declaredSize("192X96")).toBe(96);
    expect(declaredSize("any")).toBe(Infinity);
    expect(declaredSize("")).toBe(0);
  });
});

describe("candidate discovery", () => {
  const html = `<!doctype html><html><head>
    <base href="/app/">
    <!-- <link rel="icon" href="/commented-out.png"> -->
    <link rel="stylesheet" href="/site.css">
    <LINK REL="shortcut icon" HREF="favicon.ico">
    <link rel=icon type=image/png sizes=32x32 href="/icon-32.png">
    <link rel="icon" type="image/svg+xml" href="https://cdn.example.com/logo.svg?v=1&amp;x=2">
    <link rel="apple-touch-icon" sizes="120x120" href="/touch-120.png">
    <link sizes="180x180" rel="apple-touch-icon-precomposed" href='/touch-180.png' />
    <link rel="mask-icon" href="/mask.svg" color="#000">
    <link rel="manifest" href="/site.webmanifest">
    <link rel="icon" href="data:image/png;base64,iVBORw==">
    <link rel="icon" href="javascript:alert(1)">
  </head><body></body></html>`;

  test("reads icon links and the manifest, resolved against <base>", () => {
    const { icons: found, manifests } = discoverCandidates(html, "https://example.com/start");
    expect(manifests).toEqual(["https://example.com/site.webmanifest"]);
    expect(found.map(({ url, kind, size }) => [url, kind, size])).toEqual([
      ["https://example.com/app/favicon.ico", "link-icon", 0],
      ["https://example.com/icon-32.png", "link-icon", 32],
      ["https://cdn.example.com/logo.svg?v=1&x=2", "link-icon", Infinity],
      ["https://example.com/touch-120.png", "touch-icon", 120],
      ["https://example.com/touch-180.png", "touch-icon", 180],
      ["data:image/png;base64,iVBORw==", "link-icon", 0],
    ]);
  });

  test("manifest icons: any before maskable, monochrome left out", () => {
    const found = manifestCandidates(
      {
        icons: [
          { src: "icons/512.png", sizes: "512x512", purpose: "maskable" },
          { src: "icons/192.png", sizes: "192x192" },
          { src: "icons/mono.png", sizes: "512x512", purpose: "monochrome" },
          { src: 42 },
        ],
      },
      "https://example.com/static/site.webmanifest",
    );
    expect(found.map(({ url, maskable }) => [url, maskable])).toEqual([
      ["https://example.com/static/icons/512.png", true],
      ["https://example.com/static/icons/192.png", false],
    ]);
    expect(manifestCandidates(null, "https://example.com/")).toEqual([]);
  });

  test("ranking follows the documented order and drops duplicates", () => {
    const { icons: found } = discoverCandidates(html, "https://example.com/start");
    const manifest = manifestCandidates(
      {
        icons: [
          { src: "/m-512.png", sizes: "512x512", purpose: "maskable" },
          { src: "/m-192.png", sizes: "192x192", purpose: "any maskable" },
        ],
      },
      "https://example.com/site.webmanifest",
    );
    const ranked = rankCandidates([
      ...originCandidates("https://example.com"),
      ...found,
      ...manifest,
      { url: "https://example.com/app/favicon.ico", kind: "catalog" },
    ]).map((c: { url: string; kind: string }) => c.kind + " " + c.url);
    expect(ranked).toEqual([
      "catalog https://example.com/app/favicon.ico",
      "touch-icon https://example.com/touch-180.png",
      "touch-icon https://example.com/touch-120.png",
      "link-icon https://cdn.example.com/logo.svg?v=1&x=2",
      "link-icon https://example.com/icon-32.png",
      "manifest https://example.com/m-192.png",
      "manifest https://example.com/m-512.png",
      "link-icon data:image/png;base64,iVBORw==",
      "origin-touch-icon https://example.com/apple-touch-icon.png",
      "origin-favicon https://example.com/favicon.ico",
    ]);
  });

  test("the favicon service is asked by host only", () => {
    expect(serviceCandidate("example.com")).toEqual({
      url: "https://www.google.com/s2/favicons?domain=example.com&sz=128",
      kind: "service",
    });
  });
});

describe("choosing an icon", () => {
  const r = (name: string, size: number) => ({ name, size });

  test("the first at 48px or more wins", () => {
    expect(choose([r("a", 16), r("b", 64), r("c", 512)])).toEqual(r("b", 64));
  });

  test("else the largest at 32px or more, earliest on a tie", () => {
    expect(choose([r("a", 32), r("b", 16), r("c", 40), r("d", 40)])).toEqual(r("c", 40));
  });

  test("below 32px nothing is chosen", () => {
    expect(choose([r("a", 16), r("b", 24), r("c", 0)])).toBeNull();
    expect(choose([])).toBeNull();
  });
});

describe("retry decision", () => {
  const base = {
    host: "example.com",
    entry: undefined as object | undefined,
    catalogIcon: "",
    hasFile: false,
    today: "2026-12-20",
    all: false,
    only: [] as string[],
  };

  test("new hosts and hosts without a file are fetched", () => {
    expect(needsFetch({ ...base, entry: undefined })).toBe(true);
    expect(needsFetch({ ...base, entry: { source: "x", date: "2026-12-19" } })).toBe(true);
  });

  test("a host with a file is left alone", () => {
    expect(needsFetch({ ...base, hasFile: true, entry: { source: "x", date: "2025-01-01" } })).toBe(
      false,
    );
  });

  test("a miss is retried after 7 days", () => {
    const miss = (date: string) => ({ ...base, entry: { miss: "HTTP 403", date } });
    expect(needsFetch(miss("2026-12-14"))).toBe(false);
    expect(needsFetch(miss("2026-12-13"))).toBe(true);
  });

  test("a changed catalog icon is refetched, file or not", () => {
    const entry = { source: "x", date: "2026-12-20", catalogIcon: "https://a/x.png" };
    expect(needsFetch({ ...base, hasFile: true, entry, catalogIcon: "https://a/x.png" })).toBe(false);
    expect(needsFetch({ ...base, hasFile: true, entry, catalogIcon: "https://a/y.png" })).toBe(true);
    expect(needsFetch({ ...base, hasFile: true, entry, catalogIcon: "" })).toBe(true);
    const missed = { miss: "timeout", date: "2026-12-20" };
    expect(needsFetch({ ...base, entry: missed, catalogIcon: "https://a/new.png" })).toBe(true);
  });

  test("--all and --host override", () => {
    expect(needsFetch({ ...base, hasFile: true, all: true })).toBe(true);
    expect(needsFetch({ ...base, hasFile: true, only: ["example.com"] })).toBe(true);
    expect(needsFetch({ ...base, all: true, only: ["other.com"] })).toBe(false);
  });
});

test("catalog hosts: first site per host, first icon set on any of them", () => {
  const tree = [
    {
      sub: [
        {
          item: [
            { url: "https://www.example.com/a", name: "A" },
            { url: "https://example.com/b", name: "B", icon: "https://example.com/b.png" },
            { url: "http://localhost:3000/", name: "Local", icon: "x" },
            { url: "https://other.org/", name: "Other" },
          ],
        },
      ],
    },
  ];
  expect([...catalogHosts(tree)]).toEqual([
    ["example.com", { url: "https://www.example.com/a", icon: "https://example.com/b.png" }],
    ["other.org", { url: "https://other.org/", icon: "" }],
  ]);
});

test("data/icons.json is sorted, unique and recorded in icon-sources.json", () => {
  const list = icons as string[];
  const records = sources as Record<string, { source?: string }>;
  expect([...list].sort()).toEqual(list);
  expect(new Set(list).size).toBe(list.length);
  for (const host of list) {
    expect(isPlainHost(host)).toBe(true);
    expect(records[host]?.source).toBeTruthy();
  }
});
