import { fetchOpenSourceContributions } from '../lib/openSourceContributions.js';

const json = (body, status = 200, cacheControl = 'no-store') =>
  Response.json(body, { status, headers: { 'Cache-Control': cacheControl } });

const getViews = async (url, env) => {
  const sql = url.searchParams.get('mode') === 'increment'
    ? 'UPDATE views SET count = count + 1 WHERE id = 1 RETURNING count'
    : 'SELECT count FROM views WHERE id = 1';
  const row = await env.DB.prepare(sql).first();
  if (!row) throw new Error('The views row is missing');
  return json({ views: row.count });
};

const getContributions = async (url, ctx) => {
  const cacheKey = `${url.origin}/api/open-source`;
  const cached = await caches.default.match(cacheKey);
  if (cached) return cached;

  const prs = await fetchOpenSourceContributions();
  const response = json({ prs, updatedAt: Date.now() }, 200, 'public, max-age=0, s-maxage=21600');
  ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
  return response;
};

// Only /api/* reaches this Worker. Cloudflare serves everything else from dist.
export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);

    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/portfolio-meta') return await getViews(url, env);
      if (url.pathname === '/api/open-source') return await getContributions(url, ctx);
    } catch (error) {
      console.error(JSON.stringify({ path: url.pathname, message: String(error) }));
      return json({ error: 'Temporarily unavailable' }, 502);
    }
    return json({ error: 'Not found' }, 404);
  },
};
