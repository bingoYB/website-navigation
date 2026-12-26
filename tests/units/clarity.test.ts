/** @jest-environment jsdom */

import { mayRecord, record } from "../../utils/clarity";
import { catalogIndex } from "../../utils/favorites";

const listed = { url: "https://example.com/", name: "Example", desc: "Listed" };
const index = catalogIndex([listed]);

test("private pages and visitors with private addresses are not recorded", () => {
  expect(mayRecord("/", [listed], index)).toBe(true);
  expect(mayRecord("/media", [], index)).toBe(true);
  expect(mayRecord("/me", [listed], index)).toBe(false);
  expect(mayRecord("/me/", [listed], index)).toBe(false);
  expect(mayRecord("/admin", [listed], index)).toBe(false);
  expect(
    mayRecord("/", [listed, { url: "https://intranet.test/x" }], index),
  ).toBe(false);
});

test("the script loads once, when recording is first allowed", () => {
  const scripts = () => document.querySelectorAll("script#clarity");
  record("abc", false);
  expect(scripts()).toHaveLength(0);
  expect(window.clarity).toBeUndefined();
  record("abc", true);
  record("abc", true);
  expect(scripts()).toHaveLength(1);
  expect((scripts()[0] as HTMLScriptElement).src).toBe(
    "https://www.clarity.ms/tag/abc",
  );
  record("abc", false);
  record("abc", true);
  expect(window.clarity.q).toEqual([["stop"], ["start"]]);
  expect(scripts()).toHaveLength(1);
});
