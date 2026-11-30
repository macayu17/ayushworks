import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import handler from '../api/portfolio-meta.js';

const getCounter = async (mode) => {
  const response = {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
  };
  await handler({ method: 'GET', query: { mode } }, response);
  return {
    status: response.status.mock.calls[0][0],
    body: JSON.parse(response.send.mock.calls[0][0]),
  };
};

describe('portfolio view counter API', () => {
  beforeEach(() => {
    vi.stubEnv('COUNTER_API_WORKSPACE', 'example-workspace');
    vi.stubEnv('COUNTER_API_TOKEN', 'test-token');
    vi.stubEnv('COUNTER_API_COUNTER', '');
    vi.stubEnv('COUNTER_API_VIEW_OFFSET', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test.each([
    ['current', ''],
    ['increment', '/up'],
  ])('uses v2 for %s and carries the historical baseline forward', async (mode, path) => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { up_count: 12, down_count: 0 } }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getCounter(mode)).resolves.toEqual({ status: 200, body: { views: 401 } });
    expect(fetchMock).toHaveBeenCalledWith(
      `https://api.counterapi.dev/v2/example-workspace/portfolio${path}`,
      expect.objectContaining({ headers: { Authorization: 'Bearer test-token' } }),
    );
  });

  test('accepts an existing total without applying the historical offset again', async () => {
    vi.stubEnv('COUNTER_API_VIEW_OFFSET', '0');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ data: { up_count: 510 } })));

    await expect(getCounter('current')).resolves.toEqual({ status: 200, body: { views: 510 } });
  });

  test('returns unavailable when the token is missing', async () => {
    vi.stubEnv('COUNTER_API_TOKEN', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(getCounter('current')).resolves.toMatchObject({ status: 503 });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
