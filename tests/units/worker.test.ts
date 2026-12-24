/** @jest-environment node */
import worker from "../../worker/index";

const site = "https://preview.example.workers.dev";
const secrets = {
  GITHUB_TOKEN: "token",
  TURNSTILE_SECRET_KEY: "secret",
  TURNSTILE_SITE_KEY: "site-key",
};
const assets = jest.fn(async () => new Response("asset", { status: 404 }));
const call = (path: string, init?: RequestInit, env = {}) =>
  worker.fetch(new Request(site + path, init), { ASSETS: { fetch: assets }, ...env });
const post = (origin: string) =>
  call("/api/submit", { method: "POST", headers: { Origin: origin }, body: "{}" }, secrets);

beforeEach(() => assets.mockClear());

test("leaves everything but the endpoint to the static files", async () => {
  expect((await call("/missing")).status).toBe(404);
  expect((await call("/api/other")).status).toBe(404);
  expect(assets).toHaveBeenCalledTimes(2);
});

test("a missing file is not kept by browsers", async () => {
  assets.mockResolvedValueOnce(
    new Response("asset", {
      status: 404,
      headers: { "Cache-Control": "public, max-age=31536000, immutable", ETag: "x" },
    }),
  );
  const response = await call("/_next/static/chunks/next-version.js");
  expect(response.status).toBe(404);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(response.headers.get("ETag")).toBe("x");
  expect(await response.text()).toBe("asset");
});

test("reports the form as disabled until every secret is set", async () => {
  expect(await (await call("/api/submit")).json()).toEqual({ enabled: false, siteKey: null });
  expect(await (await call("/api/submit", {}, secrets)).json()).toEqual({
    enabled: true,
    siteKey: "site-key",
  });
  expect((await call("/api/submit", { method: "POST", body: "{}" })).status).toBe(503);
  expect(assets).not.toHaveBeenCalled();
});

test("accepts the site's own origin and the listed ones only", async () => {
  // 400 means the request passed the origin check and failed Turnstile.
  expect((await post(site)).status).toBe(400);
  expect((await post("https://nav.imbingo.top")).status).toBe(400);
  expect((await post("https://example.com")).status).toBe(403);
  expect((await post("https://nav.imbingo.top.example.com")).status).toBe(403);
});

test("rejects other methods", async () => {
  const response = await call("/api/submit", { method: "PUT" }, secrets);
  expect(response.status).toBe(405);
  expect(response.headers.get("Allow")).toContain("POST");
});
