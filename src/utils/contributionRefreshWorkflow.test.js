import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, test, vi } from 'vitest';
import { loadOpenSourcePRs } from './openSourcePRs';

describe('contribution refresh workflow', () => {
  const workflow = readFileSync(
    join(cwd(), '.github/workflows/refresh-contributions.yml'),
    'utf8',
  );
  const openSourceApi = readFileSync(join(cwd(), 'api/open-source.js'), 'utf8');

  test('warms the same contribution endpoint as the portfolio every 6 hours', async () => {
    expect(workflow).toContain('cron: "0 */6 * * *"');
    expect(workflow).toContain('--header "Cache-Control: no-cache"');

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ prs: [] }),
    });
    try {
      await loadOpenSourcePRs({ forceRefresh: true });
      const [[endpoint]] = fetchMock.mock.calls;
      expect(workflow).toContain(`CONTRIBUTIONS_ENDPOINT: https://www.ayushh.in${endpoint}`);
    } finally {
      fetchMock.mockRestore();
      localStorage.clear();
    }
  });

  test('can be triggered manually from GitHub Actions', () => {
    expect(workflow).toContain('workflow_dispatch:');
  });

  test('keeps the production API cache on the same 6-hour cadence', () => {
    expect(openSourceApi).toContain('s-maxage=21600, stale-while-revalidate=21600');
  });
});
