// Cloudflare Pages entry for /api/submit. Production still runs on Pages until
// its domain moves to the Worker (handbook/deployment.md); then delete functions/.
import { handleSubmit, type SubmitEnv } from "../../worker/submit";

export const onRequest = ({ request, env }: { request: Request; env: SubmitEnv }) =>
  handleSubmit(request, env);
