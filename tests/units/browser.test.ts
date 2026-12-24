import { detectBrowser } from "../../utils/browser";

const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ";
const windows = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ";
const webkit = "AppleWebKit/537.36 (KHTML, like Gecko) ";

test.each([
  [windows + webkit + "Chrome/143.0.0.0 Safari/537.36", "chrome"],
  [windows + webkit + "Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0", "edge"],
  [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0",
    "firefox",
  ],
  [
    mac + "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Safari/605.1.15",
    "safari",
  ],
  [
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1",
    "iphone",
  ],
  [
    "Mozilla/5.0 (Linux; Android 10; K) " +
      webkit +
      "Chrome/143.0.0.0 Mobile Safari/537.36",
    "android",
  ],
])("%s", (userAgent, expected) => {
  expect(detectBrowser(userAgent)).toBe(expected);
});

test.each([
  // Browsers with menus of their own get no section instead of a wrong one.
  windows + webkit + "Chrome/109.0.0.0 Safari/537.36 QQBrowser/19.0",
  windows + webkit + "Chrome/143.0.0.0 Safari/537.36 OPR/127.0.0.0",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.60",
  "Mozilla/5.0 (Linux; Android 10; K) " +
    webkit +
    "Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.0.0",
  "curl/8.7.1",
  "",
])("no section for %s", (userAgent) => {
  expect(detectBrowser(userAgent)).toBeUndefined();
});
