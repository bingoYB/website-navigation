import { isCustom, type CatalogIndex } from "./favorites";

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][] };
declare global {
  interface Window {
    clarity?: Clarity;
  }
}

// Pages about one person. They are never recorded.
const privatePage = /^\/(me|admin)(\/|$)/;

/**
 * Whether Microsoft Clarity may record this page for this visitor. Masking
 * hides text, but Clarity still sends the full address of a clicked link, so a
 * visitor whose lists hold a private address is not recorded at all.
 */
export function mayRecord(
  pathname: string,
  opened: { url: string }[],
  index: CatalogIndex,
) {
  return (
    !privatePage.test(pathname) && !opened.some((item) => isCustom(item, index))
  );
}

let loaded = false;
let recording = false;

/**
 * Turns recording on or off. The script loads the first time it is needed.
 *
 * "start" and "stop" are methods of the open source clarity-js that the public
 * API page does not list. Clarity restarts itself shortly after the address
 * changes; a "stop" sent in between waits in its queue and ends that restart.
 */
export function record(id: string, on: boolean) {
  if (on === recording) return;
  recording = on;
  if (loaded) {
    window.clarity(on ? "start" : "stop");
    return;
  }
  loaded = true;
  window.clarity ??= function (...args: unknown[]) {
    (window.clarity.q ??= []).push(args);
  };
  const script = document.createElement("script");
  script.id = "clarity";
  script.async = true;
  script.src = "https://www.clarity.ms/tag/" + id;
  document.head.append(script);
}
