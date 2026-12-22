import { outline } from "../../utils/outline";

test("headings get stable ids and plain text", () => {
  const { body, headings } = outline(
    "<h2>适合谁</h2>\n<p>a</p>\n<h2>File → <code>Save</code> &amp; 导出</h2><h3>细节</h3>",
  );
  expect(headings).toEqual([
    { id: "part-1", text: "适合谁" },
    { id: "part-2", text: "File → Save & 导出" },
  ]);
  expect(body).toContain('<h2 id="part-1">适合谁</h2>');
  expect(body).toContain('<h2 id="part-2">File → <code>Save</code> &amp;');
  expect(body).toContain("<h3>细节</h3>");
});

test("a body without headings is left alone", () => {
  expect(outline("<p>x</p>")).toEqual({ body: "<p>x</p>", headings: [] });
});
