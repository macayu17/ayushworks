import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  getLiveViewCount,
  getPortfolioViewCount,
  shouldUseDevelopmentCounter,
} from './viewCounter';

const jsonResponse = (body, ok = true, status = ok ? 200 : 500) => ({
  ok,
  status,
  json: () => Promise.resolve(body),
});

describe('live view counter', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  test('reads the current count from the proxy when an increment fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'Not found' }, false, 404))
      .mockResolvedValueOnce(jsonResponse({ views: 470 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getLiveViewCount()).resolves.toBe(470);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/portfolio-meta?mode=increment',
      { cache: 'no-store' },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/portfolio-meta?mode=current',
      { cache: 'no-store' },
    );
  });

  test('shares an increment between concurrent loads and reads on the next load', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ views: 390 }))
      .mockResolvedValueOnce(jsonResponse({ views: 391 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(Promise.all([getLiveViewCount(), getLiveViewCount()])).resolves.toEqual([390, 390]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(getLiveViewCount()).resolves.toBe(391);
    expect(fetchMock).toHaveBeenLastCalledWith('/api/portfolio-meta?mode=current', { cache: 'no-store' });
  });

  test('uses the cached total when the proxy is unavailable', async () => {
    localStorage.setItem('portfolio-live-view-count', '470');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, false, 503)));

    await expect(getLiveViewCount()).resolves.toBe(470);
  });

  test('does not use the development counter on production domains even with a dev build flag', () => {
    expect(shouldUseDevelopmentCounter({
      isViteDev: true,
      hostname: 'ayushh.in',
    })).toBe(false);
  });

  test('uses the live counter on production domains even with a dev build flag', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ views: 389 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getPortfolioViewCount({
      isViteDev: true,
      hostname: 'ayushh.in',
    })).resolves.toBe(389);

    expect(localStorage.getItem('portfolio-dev-view-count')).toBeNull();
  });
});
