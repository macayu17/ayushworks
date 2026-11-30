import { env } from 'node:process';

const COUNTER_API_BASE_URL = 'https://api.counterapi.dev/v2';
const HISTORICAL_VIEW_BASELINE = 389;

const sendJson = (response, statusCode, body) => {
  response.setHeader('Content-Type', 'application/json');
  response.setHeader('Cache-Control', 'no-store, max-age=0');
  response.status(statusCode).send(JSON.stringify(body));
};

const fetchCounterValue = async (url, token) => {
  const upstreamResponse = await fetch(url, {
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(4000),
  });

  if (!upstreamResponse.ok) {
    throw new Error(`Upstream counter request failed with status ${upstreamResponse.status}`);
  }

  const payload = await upstreamResponse.json();
  const count = payload?.data?.up_count;
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error('Upstream counter response did not include a valid up count');
  }

  return count;
};

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  const workspace = env.COUNTER_API_WORKSPACE?.trim();
  const token = env.COUNTER_API_TOKEN?.trim();
  const counter = env.COUNTER_API_COUNTER?.trim() || 'portfolio';
  const offset = Number(env.COUNTER_API_VIEW_OFFSET?.trim() || HISTORICAL_VIEW_BASELINE);

  if (!workspace || !token || !Number.isSafeInteger(offset) || offset < 0) {
    sendJson(response, 503, { error: 'View counter configuration is unavailable' });
    return;
  }

  const path = request.query?.mode === 'increment' ? '/up' : '';
  const url = `${COUNTER_API_BASE_URL}/${encodeURIComponent(workspace)}/${encodeURIComponent(counter)}${path}`;

  try {
    const count = await fetchCounterValue(url, token);
    sendJson(response, 200, { views: Math.max(count + offset, HISTORICAL_VIEW_BASELINE) });
  } catch (error) {
    sendJson(response, 502, {
      error: 'Failed to load view count from upstream counter service',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
