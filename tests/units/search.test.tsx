/** @jest-environment jsdom */

import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ConsultPick } from "../../utils/consult";

// Jest has no "@/" alias here, so the imports of the components are mocked by
// name, most of them with the real module.
const mockTrack = jest.fn();
let mockWords: ((url: string) => string) | undefined;
jest.mock("@/styles/ai.css", () => ({}), { virtual: true });
jest.mock(
  "@/utils/events",
  () => ({ track: (...args: unknown[]) => mockTrack(...args) }),
  { virtual: true },
);
jest.mock("@/utils/config", () => ({ apiBase: "" }), { virtual: true });
jest.mock("@/utils/assetPath", () => ({ assetPath: (p: string) => p }), {
  virtual: true,
});
jest.mock("@/service", () => ({ getSearchSuggestions: async () => [] }), {
  virtual: true,
});
jest.mock(
  "@/state/catalog",
  () => ({ useLiveSites: (sites: unknown) => sites }),
  { virtual: true },
);
jest.mock("@/state/keywords", () => ({ useKeywords: () => mockWords }), {
  virtual: true,
});
jest.mock("@/state/consult", () => jest.requireActual("../../state/consult"), {
  virtual: true,
});
jest.mock("@/utils/search", () => jest.requireActual("../../utils/search"), {
  virtual: true,
});
jest.mock("@/utils/consult", () => jest.requireActual("../../utils/consult"), {
  virtual: true,
});
jest.mock("@/utils/engines", () => jest.requireActual("../../utils/engines"), {
  virtual: true,
});
jest.mock("@/utils/recent", () => jest.requireActual("../../utils/recent"), {
  virtual: true,
});
jest.mock("@/utils/display", () => jest.requireActual("../../utils/display"), {
  virtual: true,
});
jest.mock("@/utils/keyBoard", () => jest.requireActual("../../utils/keyBoard"), {
  virtual: true,
});
jest.mock(
  "@/utils/hooks/useLocalStorage",
  () => jest.requireActual("../../utils/hooks/useLocalStorage"),
  { virtual: true },
);
jest.mock(
  "@/utils/favorites",
  () => ({ catalogIndex: () => null, isCustom: () => false }),
  { virtual: true },
);
jest.mock("../../components/Favorites", () => ({
  useFavorites: () => ({ items: [] }),
}));
jest.mock("../../components/SiteIcon", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("../../components/Segmented", () => ({
  __esModule: true,
  default: ({ options, onChange }: never) => (
    <div>
      {(options as { value: string }[]).map(({ value }) => (
        <button
          key={value}
          onClick={() => (onChange as (v: string) => void)(value)}
        >
          {value}
        </button>
      ))}
    </div>
  ),
}));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));
jest.mock("next/dynamic", () => ({
  __esModule: true,
  default: () => jest.requireActual("../../components/Consult").default,
}));

const sites = [
  { name: "去背景", url: "https://cut.example/", desc: "去掉图片背景" },
  { name: "压图", url: "https://small.example/", desc: "压缩图片" },
];
const pick: ConsultPick = {
  url: "https://cut.example/",
  name: "去背景",
  reason: "一键去掉 <b>背景</b>。",
};

type Reply = { status?: number; body: unknown };
const fetchMock = jest.fn();
let signals: AbortSignal[];
let replies: ((reply: Reply) => void)[];
/** Requests to POST wait for answer(). */
function serve(status: Reply | Error) {
  signals = [];
  replies = [];
  const respond = ({ status = 200, body }: Reply) => ({
    ok: status < 400,
    status,
    json: async () => body,
  });
  fetchMock.mockReset().mockImplementation((_, init?: RequestInit) => {
    if (init?.method !== "POST")
      return status instanceof Error
        ? Promise.reject(status)
        : Promise.resolve(respond(status));
    signals.push(init.signal!);
    return new Promise((resolve, reject) => {
      replies.push((reply) => resolve(respond(reply)));
      init.signal!.addEventListener("abort", () => reject(new Error("abort")));
    });
  });
  global.fetch = fetchMock as never;
}
const posts = () => fetchMock.mock.calls.filter(([, init]) => init);
const answer = (reply: Reply) => act(async () => replies.at(-1)!(reply));

const box = () => screen.getByRole("combobox") as HTMLInputElement;
const options = () => screen.queryAllByRole("option");
const texts = () => options().map((option) => option.textContent);
const option = (start: string) =>
  options().find((o) => o.textContent.includes(start))!;
const press = (key: string) => fireEvent.keyDown(box(), { key, code: key });
const type = (value: string) =>
  act(async () => {
    fireEvent.change(box(), { target: { value } });
  });

/** A fresh copy each time: the status of 问仙人 is asked once per page load. */
async function open(status: Reply | Error = { body: { enabled: true } }) {
  serve(status);
  let Search: (props: { sites: typeof sites }) => React.ReactElement;
  jest.isolateModules(() => {
    // One React for the test and the fresh modules.
    jest.doMock("react", () => react);
    jest.doMock("react/jsx-runtime", () => jsx);
    Search = jest.requireActual("../../components/Search").default;
  });
  const view = render(<Search sites={sites} />);
  await act(async () => {
    fireEvent.focus(box());
  });
  return view;
}
const react = jest.requireActual("react");
const jsx = jest.requireActual("react/jsx-runtime");
const openTab = jest.fn();
const said = () => screen.getByRole("status").textContent;

beforeEach(() => {
  mockTrack.mockClear();
  openTab.mockClear();
  mockWords = undefined;
  localStorage.clear();
  window.open = openTab as never;
});

describe("results", () => {
  test("Enter searches the web, as before", async () => {
    await open();
    await type("图片");
    press("Enter");
    expect(openTab.mock.calls[0][0]).toBe(
      "https://www.baidu.com/s?wd=" + encodeURIComponent("图片"),
    );
    expect(mockTrack.mock.calls).toEqual([["search", "engine"]]);
  });

  test("the words of data/keywords.json find a site once they are in", async () => {
    const view = await open();
    await type("抠图");
    expect(option("去背景")).toBeUndefined();
    view.unmount();
    mockWords = (url) => (url === sites[0].url ? "抠图" : "");
    await open();
    await type("抠图");
    expect(option("去背景")).toBeDefined();
  });

  test("without a local result the assistants are offered", async () => {
    await open();
    await type("写一首诗");
    expect(texts()).toEqual([
      "写一首诗百度搜索",
      "仙问仙人：写一首诗从本站挑几个",
      "问秘塔AI 助手",
      "问 KimiAI 助手",
      "问 ChatGPTAI 助手",
    ]);
    expect(said()).toMatch(/站内没有/);
    fireEvent.click(option("问秘塔"));
    expect(openTab.mock.calls[0][0]).toBe(
      "https://metaso.cn/?q=" + encodeURIComponent("写一首诗"),
    );
    expect(mockTrack.mock.calls).toEqual([
      ["search", "ai"],
      ["search_no_result"],
    ]);
  });

  test("a stored engine keeps working, an assistant too", async () => {
    localStorage.setItem("search_engine", '{"engine":"Kimi"}');
    await open();
    await type("图片");
    expect(texts()[0]).toBe("图片问 Kimi");
    press("Enter");
    expect(openTab.mock.calls[0][0]).toMatch(/^https:\/\/www\.kimi\.com\//);
    expect(mockTrack).toHaveBeenCalledWith("search", "ai");
  });
});

describe("问仙人", () => {
  const ask = async (question = "图片") => {
    await type(question);
    await act(async () => {
      fireEvent.click(option("问仙人"));
    });
  };

  test.each([
    ["off", { body: { enabled: false } }],
    ["missing", { status: 404, body: {} }],
    ["unreachable", new Error("offline")],
  ])("is not shown when it is %s", async (_, status) => {
    await open(status);
    await type("图片");
    expect(texts().join()).not.toMatch(/仙人/);
    expect(option("去背景")).toBeDefined();
  });

  test("asks for its status once and never asks while typing", async () => {
    await open();
    await type("图");
    await type("图片");
    fireEvent.blur(box());
    fireEvent.focus(box());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // After the local results.
    expect(texts().at(-1)).toBe("仙问仙人：图片从本站挑几个");
  });

  test("answers with sites that open like other results", async () => {
    await open();
    await type("图片");
    press("ArrowUp");
    expect(box().getAttribute("aria-activedescendant")).toBe("option-3");
    await act(async () => {
      press("Enter");
    });
    expect(posts()).toHaveLength(1);
    expect(posts()[0][0]).toBe("/api/consult");
    expect(JSON.parse(posts()[0][1].body)).toEqual({ question: "图片" });
    expect(said()).toMatch(/翻目录/);
    // Nothing to choose yet: Enter must not leave for the web search.
    press("Enter");
    press("ArrowDown");
    expect(openTab).not.toHaveBeenCalled();
    expect(box().getAttribute("aria-activedescendant")).toBeNull();

    await answer({ body: { picks: [pick] } });
    expect(said()).toMatch(/1 个网站/);
    expect(screen.getByText("AI 生成，仅供参考")).toBeDefined();
    // The reason is text, never markup.
    expect(options()[0].textContent).toContain("<b>背景</b>");
    expect(options()[0].querySelector("b")).toBeNull();
    press("Enter");
    expect(openTab.mock.calls[0][0]).toBe(pick.url);
    expect(JSON.parse(localStorage.getItem("recent.v1")!)[0].url).toBe(
      pick.url,
    );
    expect(mockTrack.mock.calls).toEqual([
      ["action", "consult"],
      ["action", "consult_open"],
      ["outbound_click"],
    ]);

    // Back in the box: the answer is still there and not asked for again.
    fireEvent.focus(box());
    expect(options()[0].textContent).toContain("去背景");
    expect(posts()).toHaveLength(1);
  });

  test("shows four sites at most and none with a strange address", async () => {
    await open();
    await ask();
    const many = Array.from({ length: 6 }, (_, i) => ({
      ...pick,
      url: "https://" + i + ".example/",
    }));
    await answer({
      body: { picks: [{ ...pick, url: "javascript:alert(1)" }, null, ...many] },
    });
    expect(document.querySelectorAll(".pick")).toHaveLength(4);
  });

  test("hands the same question to an assistant", async () => {
    await open();
    await ask();
    await answer({ body: { picks: [pick] } });
    press("ArrowDown");
    press("ArrowDown");
    press("Enter");
    expect(openTab.mock.calls[0][0]).toBe(
      "https://www.kimi.com/_prefill_chat?send_immediately=true&prefill_prompt=" +
        encodeURIComponent("图片"),
    );
    expect(mockTrack).toHaveBeenCalledWith("search", "ai");
  });

  test("says so when nothing fits", async () => {
    await open();
    await ask();
    await answer({ body: { picks: [] } });
    expect(said()).toMatch(/没有找到合适的网站/);
    expect(texts()).toEqual(["问秘塔", "问 Kimi", "问 ChatGPT"]);
    expect(mockTrack).toHaveBeenCalledWith("action", "consult_none");
  });

  test.each([
    ["busy", 429, /过一会儿/, true],
    ["daily", 429, /明天再来/, false],
    ["failed", 502, /没有问成/, true],
    ["off", 503, /不在/, false],
  ])("explains %s", async (code, status, message, again) => {
    await open();
    await ask();
    await answer({ status, body: { error: "x", code } });
    expect(said()).toMatch(message);
    expect(texts().includes("再问一次")).toBe(again);
    expect(option("问 Kimi")).toBeDefined();
    expect(mockTrack).not.toHaveBeenCalledWith("action", "consult_none");
  });

  test("can be asked again after a failure", async () => {
    await open();
    await ask();
    await answer({ status: 500, body: null });
    await act(async () => {
      press("Enter");
    });
    expect(posts()).toHaveLength(2);
    await answer({ body: { picks: [pick] } });
    expect(options()[0].textContent).toContain("去背景");
  });

  test("a question that is too long is not sent", async () => {
    await open();
    await ask("长".repeat(121));
    expect(posts()).toHaveLength(0);
    expect(said()).toMatch(/120 个字/);
    expect(mockTrack).not.toHaveBeenCalled();
  });

  test("changing the text cancels the request", async () => {
    await open();
    await ask();
    expect(signals[0].aborted).toBe(false);
    await type("图片压");
    expect(signals[0].aborted).toBe(true);
    expect(document.querySelector(".consult")).toBeNull();
    expect(texts()[0]).toBe("图片压百度搜索");
  });

  test("gives up after half a minute", async () => {
    jest.useFakeTimers();
    try {
      await open();
      await ask();
      await act(async () => {
        await jest.advanceTimersByTimeAsync(30_000);
      });
      expect(said()).toMatch(/没有问成/);
    } finally {
      jest.useRealTimers();
    }
  });
});
