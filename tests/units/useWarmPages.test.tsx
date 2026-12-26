/** @jest-environment jsdom */
import { renderHook } from "@testing-library/react";
import useWarmPages from "../../components/Layout/useWarmPages";

const prefetch = jest.fn();
const router = { prefetch };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const idle = { drawer: false, paused: false };
const hrefs = ["/nav/tools", "/nav/dev"];
let small = false;
function connection(value?: object) {
  Object.defineProperty(navigator, "connection", {
    value,
    configurable: true,
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  prefetch.mockClear();
  small = false;
  connection();
  window.matchMedia = jest.fn(() => ({ matches: small })) as never;
});
afterEach(() => jest.useRealTimers());

test("fetches the pages one after the other once the page has settled", () => {
  renderHook(() => useWarmPages(hrefs, idle));
  expect(prefetch).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1000);
  expect(prefetch.mock.calls).toEqual([["/nav/tools"]]);
  jest.runAllTimers();
  expect(prefetch.mock.calls).toEqual([["/nav/tools"], ["/nav/dev"]]);
});

test("stops when the rail goes away", () => {
  const { unmount } = renderHook(() => useWarmPages(hrefs, idle));
  jest.advanceTimersByTime(1000);
  unmount();
  jest.runAllTimers();
  expect(prefetch).toHaveBeenCalledTimes(1);
});

test("makes way for a page the visitor waits for, then goes on", () => {
  const { rerender } = renderHook((state) => useWarmPages(hrefs, state), {
    initialProps: idle,
  });
  jest.advanceTimersByTime(1000);
  rerender({ ...idle, paused: true });
  jest.runAllTimers();
  expect(prefetch.mock.calls).toEqual([["/nav/tools"]]);
  rerender(idle);
  jest.runAllTimers();
  expect(prefetch.mock.calls).toEqual([["/nav/tools"], ["/nav/dev"]]);
});

test("waits for the drawer on small screens", () => {
  small = true;
  const { rerender } = renderHook((state) => useWarmPages(hrefs, state), {
    initialProps: idle,
  });
  jest.runAllTimers();
  expect(prefetch).not.toHaveBeenCalled();
  rerender({ ...idle, drawer: true });
  jest.runAllTimers();
  expect(prefetch).toHaveBeenCalledTimes(2);
});

test.each([{ saveData: true }, { effectiveType: "2g" }])(
  "leaves visitors with %o alone",
  (value) => {
    connection(value);
    renderHook(() => useWarmPages(hrefs, idle));
    jest.runAllTimers();
    expect(prefetch).not.toHaveBeenCalled();
  },
);
