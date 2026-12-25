import { railCurrent } from "../../utils/railCurrent";

test("sidebar highlight follows the route", () => {
  expect(railCurrent("/")).toBe("home");
  expect(railCurrent("")).toBe("home");
  expect(railCurrent("/nav/study")).toBe("study");
  expect(railCurrent("/nav/dev/")).toBe("dev");
  expect(railCurrent("/tools/doc2x")).toBe("tools");
  expect(railCurrent("/topics")).toBe("topics");
  expect(railCurrent("/topics/pdf-tools")).toBe("topics");
  expect(railCurrent("/articles")).toBe("articles");
  expect(railCurrent("/articles/doc2x")).toBe("articles");
  expect(railCurrent("/ask")).toBe("ask");
  expect(railCurrent("/me")).toBe("me");
  expect(railCurrent("/admin")).toBeUndefined();
  expect(railCurrent("/nav")).toBeUndefined();
  expect(railCurrent("/missing")).toBeUndefined();
});
