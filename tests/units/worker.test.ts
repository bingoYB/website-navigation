/** @jest-environment node */
import { visitorKey } from "../../worker/http";
import worker from "../../worker/index";

// Part of the Workers runtime.
jest.mock("cloudflare:workers", () => ({ DurableObject: class {} }), { virtual: true });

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

describe("问仙人", () => {
  const answer = jest.fn();
  const limit = jest.fn();
  const get = jest.fn((_id: unknown, _options: unknown) => ({ answer }));
  const bindings = {
    AI: {},
    CONSULTANT: { idFromName: (name: string) => name, get },
    CONSULT_LIMIT: { limit },
  };
  const ask = (body: string, headers = {}, env: object = bindings) =>
    call("/api/consult", { method: "POST", headers: { Origin: site, ...headers }, body }, env);
  const code = async (response: Promise<Response>) => {
    const { status } = await response;
    const { code, error } = await (await response).json();
    expect(error).toBeTruthy();
    return [status, code];
  };
  const question = JSON.stringify({ question: " 想抠图\n" });

  beforeEach(() => {
    answer.mockReset().mockResolvedValue([]);
    limit.mockReset().mockResolvedValue({ success: true });
    get.mockClear();
  });

  test("is off when a binding is missing, as in previews", async () => {
    const status = async (env: object) => (await call("/api/consult", {}, env)).json();
    expect(await status(bindings)).toEqual({ enabled: true });
    expect(await status({})).toEqual({ enabled: false });
    for (const name of Object.keys(bindings)) {
      const env = { ...bindings, [name]: undefined };
      expect(await status(env)).toEqual({ enabled: false });
      expect(await code(ask(question, {}, env))).toEqual([503, "off"]);
    }
    expect(answer).not.toHaveBeenCalled();
  });

  test("passes the cleaned question to the one object that counts", async () => {
    const picks = [{ url: "https://a.example/", name: "A", reason: "适合你" }];
    answer.mockResolvedValue(picks);
    const response = await ask(question, { "CF-Connecting-IP": "192.0.2.7" });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ picks });
    expect(get).toHaveBeenCalledWith("main", { locationHint: "apac" });
    expect(answer).toHaveBeenCalledWith("想抠图");
    expect(limit).toHaveBeenCalledWith({ key: "192.0.2.7" });
    expect(await (await ask(question)).json()).toEqual({ picks });
  });

  test("refuses other sites, bad questions and other methods", async () => {
    expect(await code(ask(question, { Origin: "https://example.com" }))).toEqual([403, "forbidden"]);
    for (const body of ["", "{", "null", "[]", '{"question":1}', '{"question":" "}'])
      expect(await code(ask(body))).toEqual([400, "invalid"]);
    expect(await code(ask(question, { "Content-Length": "3000" }))).toEqual([400, "invalid"]);
    expect((await call("/api/consult", { method: "PUT" }, bindings)).status).toBe(405);
    expect((await call("/api/consult", { method: "OPTIONS" }, bindings)).status).toBe(204);
    expect(limit).not.toHaveBeenCalled();
    expect(answer).not.toHaveBeenCalled();
  });

  test("tells a visitor who asks too fast from a day that is used up", async () => {
    answer.mockResolvedValueOnce("daily").mockResolvedValueOnce("failed");
    expect(await code(ask(question))).toEqual([429, "daily"]);
    expect(await code(ask(question))).toEqual([502, "failed"]);
    limit.mockResolvedValueOnce({ success: false });
    expect(await code(ask(question))).toEqual([429, "busy"]);
    expect(answer).toHaveBeenCalledTimes(2);
  });

  test("answers daily when the count or the limit cannot be read", async () => {
    const log = jest.spyOn(console, "error");
    limit.mockRejectedValueOnce(new Error("down"));
    expect(await code(ask(question))).toEqual([429, "daily"]);
    expect(answer).not.toHaveBeenCalled();
    answer.mockRejectedValueOnce(new Error("storage: 想抠图"));
    expect(await code(ask(question))).toEqual([429, "daily"]);
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
});

test("a visitor is one IPv4 address or one IPv6 network", () => {
  const key = (ip: string) =>
    visitorKey(new Request(site, { headers: ip ? { "CF-Connecting-IP": ip } : {} }));
  expect(key("192.0.2.7")).toBe("192.0.2.7");
  expect(key("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2");
  expect(key("2001:db8:1:2::9")).toBe("2001:db8:1:2");
  expect(key("2001:db8::1")).toBe("2001:db8:0:0");
  expect(key("::1")).toBe("0:0:0:0");
  expect(key("")).toBe("");
});

test("the MCP endpoint is reached at its address", async () => {
  expect((await call("/mcp")).status).toBe(405);
  expect((await call("/mcp/other")).status).toBe(404);
});
