/** Sections of /start, in page order. */
export const browsers = [
  "chrome",
  "edge",
  "firefox",
  "safari",
  "iphone",
  "android",
] as const;
export type Browser = (typeof browsers)[number];

// These name Chrome or Safari in their user agent but have menus of their own.
const others =
  /MicroMessenger|QQBrowser|QQ\/|MetaSr|360|QihooBrowser|Quark|UCBrowser|UBrowser|Maxthon|LBBROWSER|MiuiBrowser|HuaweiBrowser|SamsungBrowser|baidu|OPR\/|Vivaldi|CriOS|FxiOS|EdgiOS/i;

/** The section that fits this browser, or undefined when none is sure to. */
export function detectBrowser(userAgent: string): Browser | undefined {
  if (others.test(userAgent)) return undefined;
  if (/iPhone|iPod/.test(userAgent)) return "iphone";
  if (/Android/.test(userAgent))
    return /Chrome\//.test(userAgent) && !/EdgA\//.test(userAgent)
      ? "android"
      : undefined;
  if (/Edg\//.test(userAgent)) return "edge";
  if (/Firefox\//.test(userAgent)) return "firefox";
  if (/Chrome\//.test(userAgent)) return "chrome";
  if (/Macintosh.*Safari\//.test(userAgent)) return "safari";
  return undefined;
}
