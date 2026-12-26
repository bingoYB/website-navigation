import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

/** Folders of app/ with a parameter in their path, such as "nav/[tab]". */
function parameterRoutes(folder = ""): string[] {
  return fs
    .readdirSync(path.join(root, "app", folder), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name }) => {
      const route = path.posix.join(folder, name);
      return [...(/^\[/.test(name) ? [route] : []), ...parameterRoutes(route)];
    });
}

test("page data of every route with a parameter is served without a redirect", () => {
  const rules = fs
    .readFileSync(path.join(root, "public/_redirects"), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"));
  const expected = parameterRoutes().map((route) => {
    const file =
      "__next." + route.replace(/\[(\w+)\]/g, "$$d$$$1").replace(/\//g, ".");
    const from =
      "/" + route.replace(/\[(\w+)\]/g, ":$1") + "/" + file + ".__PAGE__.txt";
    return `${from} ${from.replace(/\$/g, "%24")} 200`;
  });
  expect(expected).toContain(
    "/nav/:tab/__next.nav.$d$tab.__PAGE__.txt /nav/:tab/__next.nav.%24d%24tab.__PAGE__.txt 200",
  );
  expect([...rules].sort()).toEqual([...expected].sort());
});
