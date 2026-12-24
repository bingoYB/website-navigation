// Cloudflare Worker entry. Exported pages in docs/ are served as static assets
// without running this code; it answers /api/* and addresses no file matches,
// except those opened as a page: they get the 404 page directly.
import { handleSubmit, type SubmitEnv } from "./submit";

type Env = SubmitEnv & {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
};

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === "/api/submit")
      return handleSubmit(request, env);
    // No file matches: the asset server answers with the exported 404 page and
    // the headers public/_headers has for the address. Those let browsers keep
    // a script for a year, but while a new version is being published a script
    // can be missing for a moment.
    const response = await env.ASSETS.fetch(request);
    if (response.ok) return response;
    const missing = new Response(response.body, response);
    missing.headers.set("Cache-Control", "no-store");
    return missing;
  },
};

export default worker;
