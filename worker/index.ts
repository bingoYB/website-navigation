// Cloudflare Worker entry. Exported pages in docs/ are served as static assets
// without running this code; it answers /api/* and addresses no file matches.
import { handleSubmit, type SubmitEnv } from "./submit";

type Env = SubmitEnv & {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
};

const worker = {
  fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === "/api/submit")
      return handleSubmit(request, env);
    // No file matches: the asset server answers with the exported 404 page.
    return env.ASSETS.fetch(request);
  },
};

export default worker;
