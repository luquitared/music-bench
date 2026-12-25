// The page is static files. Only /e and /t.js reach this script (run_worker_first in wrangler.jsonc): they are passed
// on, headers included, to the analytics Worker. If that one is down, the page works as before.
export default {
  async fetch(request, env) {
    try {
      return await env.TALLY.fetch(request);
    } catch {
      return new Response(null, { status: 502 });
    }
  },
};
