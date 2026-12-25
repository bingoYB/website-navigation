/** @jest-environment jsdom */

import { act, fireEvent, render, screen } from "@testing-library/react";

// Jest has no "@/" alias here, so the imports are mocked by name.
const mockTrack = jest.fn();
jest.mock("@/styles/ai.css", () => ({}), { virtual: true });
jest.mock(
  "@/utils/events",
  () => ({ track: (...args: unknown[]) => mockTrack(...args) }),
  { virtual: true },
);
jest.mock("@/utils/aiPrompt", () => jest.requireActual("../../utils/aiPrompt"), {
  virtual: true,
});
jest.mock("@/utils/engines", () => jest.requireActual("../../utils/engines"), {
  virtual: true,
});
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));
jest.mock("next/dynamic", () => ({
  __esModule: true,
  default: () => jest.requireActual("../../components/AiPickPanel").default,
}));

import AiPick from "../../components/AiPick";

const sites = ["甲", "乙", "丙", "丁"].map((name, i) => ({
  name,
  url: `https://${i}.example/`,
}));

beforeAll(() => {
  // Used by the popover, missing in jsdom.
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.matchMedia = (() => ({ matches: false })) as never;
});
beforeEach(() => mockTrack.mockClear());

const setClipboard = (writeText: jest.Mock) =>
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
function open() {
  render(<AiPick title="图片处理" sites={sites} />);
  fireEvent.click(screen.getByRole("button", { name: /让 AI 帮我选/ }));
}
const task = () => screen.getByRole("textbox", { name: /你想办什么事/ });
const copy = () =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /复制提示词/ }));
  });

test("the assistants get the task and the sites of the group", () => {
  open();
  fireEvent.change(task(), { target: { value: "把背景去掉" } });
  const links = screen.getAllByRole("link") as HTMLAnchorElement[];
  expect(links.map((link) => link.textContent)).toEqual([
    "问秘塔",
    "问 Kimi",
    "问 ChatGPT",
  ]);
  for (const link of links) {
    const text = [...new URL(link.href).searchParams.values()].at(-1);
    expect(text).toMatch(/^我想办的事：把背景去掉\n[^]*4\. 丁 3\.example$/);
    expect(link.rel).toContain("noopener");
    expect(link.target).toBe("_blank");
  }
  expect(mockTrack).not.toHaveBeenCalled();
  links[0].addEventListener("click", (event) => event.preventDefault());
  fireEvent.click(links[0]);
  expect(mockTrack.mock.calls).toEqual([["action", "ai_prompt"]]);
});

test("Enter in the task goes on to the first assistant", () => {
  open();
  fireEvent.keyDown(task(), { key: "Enter" });
  expect(document.activeElement.textContent).toBe("问秘塔");
});

test("copies the question for other assistants and says so", async () => {
  const writeText = jest.fn().mockResolvedValue(undefined);
  setClipboard(writeText);
  open();
  await copy();
  expect(writeText.mock.calls[0][0]).toMatch(/「图片处理」[^]*1\. 甲 0\.example/);
  expect(screen.getByRole("status").textContent).toMatch(/^已复制/);
  expect(mockTrack.mock.calls).toEqual([["action", "ai_prompt"]]);
});

test("without clipboard access the question is shown and selected", async () => {
  setClipboard(jest.fn().mockRejectedValue(new Error("denied")));
  open();
  await copy();
  const text = screen.getByRole("textbox", {
    name: "提示词",
  }) as HTMLTextAreaElement;
  expect(document.activeElement).toBe(text);
  expect(text.selectionEnd).toBe(text.value.length);
});

test("a group with hardly any choice has no button", () => {
  const { container } = render(
    <AiPick
      title="小组"
      sites={sites.map((site, i) => ({ ...site, disabled: i === 0 }))}
    />,
  );
  expect(container.innerHTML).toBe("");
});
