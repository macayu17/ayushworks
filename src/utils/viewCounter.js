const DEV_VIEW_COUNT_STORAGE_KEY = 'portfolio-dev-view-count';
const DEV_VIEW_COUNT_SESSION_KEY = 'portfolio-dev-view-count-session';
const LIVE_VIEW_COUNT_CACHE_KEY = 'portfolio-live-view-count';
const LIVE_VIEW_COUNT_SESSION_KEY = 'portfolio-live-view-count-session';
const LIVE_VIEW_COUNT_ENDPOINT = '/api/portfolio-meta';
let liveViewCountRequest;

const getStorage = (type) => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return type === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
};

const readStoredCount = (storage, key) => {
  if (!storage) {
    return null;
  }

  const storedCount = Number(storage.getItem(key));
  return Number.isFinite(storedCount) && storedCount >= 0 ? storedCount : null;
};

const writeStoredCount = (storage, key, count) => {
  if (!storage || !Number.isFinite(count) || count < 0) {
    return;
  }

  storage.setItem(key, String(count));
};

const getCurrentHostname = () => {
  if (typeof window === 'undefined') {
    return '';
  }

  return window.location.hostname;
};

export const shouldUseDevelopmentCounter = ({
  isViteDev = false,
  hostname = getCurrentHostname(),
} = {}) =>
  Boolean(
    isViteDev &&
      (hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '0.0.0.0' ||
        hostname.endsWith('.localhost')),
  );

const readSafeLiveCachedCount = (storage) => {
  const cachedCount = readStoredCount(storage, LIVE_VIEW_COUNT_CACHE_KEY);

  // A persisted zero usually means we cached an old fallback value before the
  // live counter was reachable. Ignore it so production can self-heal.
  return cachedCount > 0 ? cachedCount : null;
};

const mergeWithCachedCount = (count, cachedCount) => {
  if (!Number.isFinite(count) || count < 0) {
    return cachedCount;
  }

  if (!Number.isFinite(cachedCount) || cachedCount < 0) {
    return count;
  }

  return Math.max(count, cachedCount);
};

const fetchCounterCount = async (mode) => {
  const response = await fetch(`${LIVE_VIEW_COUNT_ENDPOINT}?mode=${mode}`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`View count request failed with status ${response.status}`);
  }

  const data = await response.json();
  if (!Number.isSafeInteger(data?.views) || data.views < 0) {
    throw new Error('View count response did not include a valid count');
  }

  return data.views;
};

export const getDevelopmentViewCount = () => {
  const localStorage = getStorage('local');
  const sessionStorage = getStorage('session');
  const safeCount = readStoredCount(localStorage, DEV_VIEW_COUNT_STORAGE_KEY) ?? 0;

  if (sessionStorage?.getItem(DEV_VIEW_COUNT_SESSION_KEY)) {
    return safeCount;
  }

  const nextCount = safeCount + 1;
  writeStoredCount(localStorage, DEV_VIEW_COUNT_STORAGE_KEY, nextCount);
  sessionStorage?.setItem(DEV_VIEW_COUNT_SESSION_KEY, 'true');

  return nextCount;
};

const loadLiveViewCount = async () => {
  const localStorage = getStorage('local');
  const sessionStorage = getStorage('session');
  const cachedCount = readSafeLiveCachedCount(localStorage);
  const hasCountedThisSession = sessionStorage?.getItem(LIVE_VIEW_COUNT_SESSION_KEY) === 'true';

  if (hasCountedThisSession) {
    try {
      const currentCount = await fetchCounterCount('current');
      const resolvedCount = mergeWithCachedCount(currentCount, cachedCount);
      writeStoredCount(localStorage, LIVE_VIEW_COUNT_CACHE_KEY, resolvedCount);
      return resolvedCount;
    } catch (currentCountError) {
      if (cachedCount !== null) {
        return cachedCount;
      }

      throw currentCountError;
    }
  }

  try {
    const nextCount = await fetchCounterCount('increment');
    const resolvedCount = mergeWithCachedCount(nextCount, cachedCount);
    writeStoredCount(localStorage, LIVE_VIEW_COUNT_CACHE_KEY, resolvedCount);
    sessionStorage?.setItem(LIVE_VIEW_COUNT_SESSION_KEY, 'true');
    return resolvedCount;
  } catch (incrementError) {
    try {
      const currentCount = await fetchCounterCount('current');
      const resolvedCount = mergeWithCachedCount(currentCount, cachedCount);
      writeStoredCount(localStorage, LIVE_VIEW_COUNT_CACHE_KEY, resolvedCount);
      return resolvedCount;
    } catch {
      if (cachedCount !== null) {
        return cachedCount;
      }

      throw incrementError;
    }
  }
};

export const getLiveViewCount = () => {
  liveViewCountRequest ??= loadLiveViewCount().finally(() => {
    liveViewCountRequest = undefined;
  });
  return liveViewCountRequest;
};

export const getPortfolioViewCount = ({ isViteDev = false, hostname } = {}) => {
  if (shouldUseDevelopmentCounter({ isViteDev, hostname })) {
    return getDevelopmentViewCount();
  }

  return getLiveViewCount();
};
