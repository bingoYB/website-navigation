type ResponseData = { AS?: { Results?: { Suggests?: { Txt?: string }[] }[] } };
let sequence = 0;

export function jsonp(
  url: string,
  params: Record<string, string>,
): Promise<ResponseData | null> {
  return new Promise((resolve) => {
    const cb = `jsonpCallback${++sequence}` as const;
    const script = document.createElement("script");
    function finish(data: ResponseData | null) {
      clearTimeout(timer);
      script.remove();
      Reflect.deleteProperty(window, cb);
      resolve(data);
    }
    const timer = setTimeout(() => finish(null), 4000);
    Reflect.set(window, cb, finish);
    script.onerror = () => finish(null);
    script.src = url + "?" + new URLSearchParams({ ...params, cb });
    document.body.append(script);
  });
}
